import { generateObject, generateText } from "ai";
import {
  createLanguageModel,
  getFallbackModelId,
  isLlmRateLimitError,
  LlmRateLimitError,
  resolveLlmConfig,
} from "@/lib/llm";
import { profileExtractSchema } from "@/lib/schemas/profile-extract";
import type { ProfileFormData, WorkExperienceRole } from "@/types";

const MIN_RESUME_TEXT_LENGTH = 50;

const EXPERIENCE_LEVELS = new Set(["junior", "mid", "senior", "lead"]);
const DEGREES = new Set([
  "high_school",
  "associate",
  "bachelor",
  "master",
  "phd",
]);
const REMOTE_PREFERENCES = new Set(["remote", "onsite", "hybrid", "any"]);
const WORK_AUTH = new Set(["citizen", "permanent_resident", "visa_required"]);
const COVER_TONES = new Set(["formal", "casual", "enthusiastic"]);

export async function extractTextFromPdfBuffer(buffer: Buffer): Promise<string> {
  // Main entry runs debug self-test when loaded as CLI entry — use inner module.
  const pdfParseModule = await import("pdf-parse/lib/pdf-parse.js");
  const pdfParse =
    "default" in pdfParseModule && pdfParseModule.default
      ? pdfParseModule.default
      : pdfParseModule;
  const pdfData = await (
    pdfParse as (data: Buffer) => Promise<{ text?: string }>
  )(buffer);
  return pdfData.text?.trim() ?? "";
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function normalizeWorkExperience(value: unknown): WorkExperienceRole[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .slice(0, 3)
    .filter((item): item is Record<string, unknown> => typeof item === "object")
    .map((item) => ({
      company: asString(item.company),
      title: asString(item.title),
      startDate: asString(item.startDate ?? item.start_date),
      endDate: asString(item.endDate ?? item.end_date),
      current: Boolean(item.current),
      responsibilities: asString(item.responsibilities),
    }));
}

function pickEnum<T extends string>(
  value: unknown,
  allowed: Set<T>,
  fallback: T,
): T {
  const normalized = asString(value).toLowerCase();
  return allowed.has(normalized as T) ? (normalized as T) : fallback;
}

export function normalizeExtractedProfile(
  raw: Record<string, unknown>,
  email: string,
): ProfileFormData {
  const workExperience = normalizeWorkExperience(raw.workExperience);

  return {
    fullName: asString(raw.fullName),
    email,
    phone: asString(raw.phone),
    location: asString(raw.location),
    linkedinUrl: asString(raw.linkedinUrl),
    portfolioUrl: asString(raw.portfolioUrl),
    workAuthorization: pickEnum(
      raw.workAuthorization,
      WORK_AUTH,
      "citizen",
    ),
    currentTitle: asString(raw.currentTitle),
    experienceLevel: pickEnum(
      raw.experienceLevel,
      EXPERIENCE_LEVELS,
      "junior",
    ),
    yearsExperience: asString(raw.yearsExperience),
    skills: asStringArray(raw.skills),
    industries: asStringArray(raw.industries),
    workExperience,
    degree: pickEnum(raw.degree, DEGREES, "bachelor"),
    fieldOfStudy: asString(raw.fieldOfStudy),
    institution: asString(raw.institution),
    graduationYear: asString(raw.graduationYear),
    jobTitlesSeeking: asStringArray(raw.jobTitlesSeeking),
    remotePreference: pickEnum(raw.remotePreference, REMOTE_PREFERENCES, "any"),
    salaryExpectation: asString(raw.salaryExpectation),
    preferredLocations: asStringArray(raw.preferredLocations),
    coverLetterTone: pickEnum(raw.coverLetterTone, COVER_TONES, "formal"),
  };
}

function hasExtractedData(raw: Record<string, unknown>): boolean {
  return (
    asString(raw.fullName).length > 0 ||
    asStringArray(raw.skills).length > 0 ||
    asString(raw.currentTitle).length > 0 ||
    asString(raw.institution).length > 0
  );
}

const EXTRACTION_PROMPT = `Extract job seeker profile data from the resume text below.

workExperience: max 3 roles with company, title, startDate, endDate (YYYY-MM), current, responsibilities.
experienceLevel: junior | mid | senior | lead
degree: high_school | associate | bachelor | master | phd
workAuthorization: citizen | permanent_resident | visa_required
remotePreference: remote | onsite | hybrid | any
coverLetterTone: formal | casual | enthusiastic

Use empty string or empty array when unknown. Do not invent contact details.

Return a single JSON object only — never an array.`;

function extractJsonFromText(text: string): Record<string, unknown> {
  const trimmed = text.trim();

  // Try fenced code block first
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  let candidate = fenced?.[1]?.trim() ?? trimmed;

  // Fallback: find the first { ... } block that looks like a top-level object
  if (!candidate.startsWith("{")) {
    const braceMatch = trimmed.match(/\{[\s\S]*\}/);
    if (braceMatch) candidate = braceMatch[0];
  }

  try {
    const parsed = JSON.parse(candidate);
    return normalizeParsedJson(parsed);
  } catch {
    // Last resort: try to clean common model noise (trailing commas, comments)
    const cleaned = candidate
      .replace(/,\s*([}\]])/g, "$1")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    return normalizeParsedJson(JSON.parse(cleaned));
  }
}

function normalizeParsedJson(value: unknown): Record<string, unknown> {
  if (Array.isArray(value)) {
    const merged: Record<string, unknown> = {};
    for (const item of value) {
      if (typeof item !== "object" || item === null) continue;
      for (const [key, field] of Object.entries(item)) {
        if (Array.isArray(field) && Array.isArray(merged[key])) {
          merged[key] = [
            ...new Set([
              ...(merged[key] as unknown[]),
              ...field,
            ]),
          ];
        } else if (
          field !== null &&
          field !== undefined &&
          field !== "" &&
          merged[key] === undefined
        ) {
          merged[key] = field;
        }
      }
    }
    return merged;
  }

  if (typeof value === "object" && value !== null) {
    return value as Record<string, unknown>;
  }

  return {};
}

async function extractProfileJson(
  resumeText: string,
  userId?: string,
): Promise<Record<string, unknown>> {
  const llmConfig = await resolveLlmConfig(userId);
  if (!llmConfig) {
    throw new Error("LLM is not configured.");
  }

  const models = [...new Set([llmConfig.model, getFallbackModelId()])];
  let lastError: unknown;

  for (const modelId of models) {
    try {
      const { object } = await generateObject({
        model: createLanguageModel({ ...llmConfig, model: modelId }),
        schema: profileExtractSchema,
        temperature: 0.3,
        maxOutputTokens: 2000,
        maxRetries: 0,
        system:
          "You extract structured resume data into the provided schema. Be accurate; do not invent details.",
        prompt: `${EXTRACTION_PROMPT}\n\nResume text:\n${resumeText}`,
      });
      const record = object as unknown as Record<string, unknown>;
      if (hasExtractedData(record)) {
        return record;
      }
      lastError = new Error("Empty extraction result from generateObject");
    } catch (error) {
      if (isLlmRateLimitError(error)) {
        throw new LlmRateLimitError();
      }
      lastError = error;
    }
  }

  for (const modelId of models) {
    try {
      const { text } = await generateText({
        model: createLanguageModel({ ...llmConfig, model: modelId }),
        temperature: 0.2,
        maxOutputTokens: 2000,
        maxRetries: 0,
        system:
          "You are a precise resume parser. Output ONLY one valid JSON object (no arrays, no markdown outside the code fence, no extra text). Use exactly the field names requested. Use empty strings or empty arrays for unknown values.",
        prompt: `${EXTRACTION_PROMPT}\n\nResume text:\n${resumeText}\n\nRespond with a single JSON object inside a \`\`\`json fence.`,
      });
      const parsed = extractJsonFromText(text);
      if (hasExtractedData(parsed)) {
        return parsed;
      }
      lastError = new Error("Empty extraction result from generateText");
    } catch (error) {
      if (isLlmRateLimitError(error)) {
        throw new LlmRateLimitError();
      }
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Failed to extract profile from resume.");
}

export async function extractProfileFromResumeText(
  resumeText: string,
  email: string,
  userId?: string,
): Promise<ProfileFormData> {
  if (resumeText.length < MIN_RESUME_TEXT_LENGTH) {
    throw new Error(
      "Could not extract text from this PDF. Please try a different file.",
    );
  }

  const parsed = await extractProfileJson(resumeText, userId);
  return normalizeExtractedProfile(parsed, email);
}

export async function extractProfileFromPdfBuffer(
  buffer: Buffer,
  email: string,
  userId?: string,
): Promise<ProfileFormData> {
  const text = await extractTextFromPdfBuffer(buffer);
  return extractProfileFromResumeText(text, email, userId);
}
