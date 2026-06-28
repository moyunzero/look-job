import { generateObject, generateText } from "ai";
import {
  createLanguageModel,
  getFallbackModelId,
  isLlmRateLimitError,
  LlmRateLimitError,
  resolveLlmConfig,
} from "@/lib/llm";
import { renderResumePdfBuffer } from "@/lib/resume-pdf-document";
import {
  resumeContentSchema,
  type ResumeContent,
} from "@/lib/schemas/resume-content";
import type { ProfileFormData } from "@/types";

const GENERATION_PROMPT = `You are a professional resume writer. Turn the candidate profile below into polished resume content.

Rules:
- Write in clear, professional English unless the profile is clearly in another language — then match that language.
- summary: 2–3 concise sentences highlighting strengths and target roles.
- experience.bullets: action-oriented bullets (max 4 per role), polished from responsibilities provided.
- Do not invent employers, degrees, or contact details not in the profile.
- skills: prioritize the most relevant up to 14 items.
- dateRange: format as "YYYY.MM – YYYY.MM" or "YYYY.MM – Present".
- Keep content concise enough for a single-page resume.
- Return a single JSON object only — never an array.`;

export function hasMinimumProfileForResume(form: ProfileFormData): boolean {
  const hasExperience =
    form.workExperience.some(
      (role) => role.company.trim() || role.title.trim(),
    ) || form.currentTitle.trim().length > 0;

  return form.fullName.trim().length > 0 && (form.skills.length > 0 || hasExperience);
}

export function profileToPrompt(form: ProfileFormData): string {
  return JSON.stringify(
    {
      fullName: form.fullName,
      email: form.email,
      phone: form.phone,
      location: form.location,
      linkedinUrl: form.linkedinUrl,
      portfolioUrl: form.portfolioUrl,
      currentTitle: form.currentTitle,
      experienceLevel: form.experienceLevel,
      yearsExperience: form.yearsExperience,
      skills: form.skills,
      industries: form.industries,
      workExperience: form.workExperience,
      degree: form.degree,
      fieldOfStudy: form.fieldOfStudy,
      institution: form.institution,
      graduationYear: form.graduationYear,
      jobTitlesSeeking: form.jobTitlesSeeking,
    },
    null,
    2,
  );
}

function extractJsonFromText(text: string): Record<string, unknown> {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  const parsed = JSON.parse(candidate) as unknown;

  if (Array.isArray(parsed) && parsed.length > 0) {
    return parsed[0] as Record<string, unknown>;
  }

  return (parsed ?? {}) as Record<string, unknown>;
}

function hasResumeContent(raw: Record<string, unknown>): boolean {
  const summary = typeof raw.summary === "string" ? raw.summary.trim() : "";
  const skills = Array.isArray(raw.skills) ? raw.skills : [];
  const experience = Array.isArray(raw.experience) ? raw.experience : [];
  return summary.length > 0 || skills.length > 0 || experience.length > 0;
}

async function generateResumeContentJson(
  form: ProfileFormData,
  userId?: string,
): Promise<ResumeContent> {
  const llmConfig = await resolveLlmConfig(userId);
  if (!llmConfig) {
    throw new Error("LLM is not configured.");
  }

  const models = [...new Set([llmConfig.model, getFallbackModelId()])];
  const prompt = `${GENERATION_PROMPT}\n\nProfile:\n${profileToPrompt(form)}`;
  let lastError: unknown;

  for (const modelId of models) {
    try {
      const { object } = await generateObject({
        model: createLanguageModel({ ...llmConfig, model: modelId }),
        schema: resumeContentSchema,
        temperature: 0.4,
        maxOutputTokens: 2000,
        maxRetries: 0,
        system:
          "You write professional resume content into the provided schema. Be accurate.",
        prompt,
      });

      if (hasResumeContent(object as unknown as Record<string, unknown>)) {
        return object;
      }

      lastError = new Error("Empty resume content from generateObject");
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
        temperature: 0.4,
        maxOutputTokens: 2000,
        maxRetries: 0,
        system:
          "Return only valid JSON for resume fields: fullName, headline, contactLine, summary, skills, experience, educationLine.",
        prompt,
      });

      const parsed = resumeContentSchema.parse(extractJsonFromText(text));
      if (hasResumeContent(parsed as unknown as Record<string, unknown>)) {
        return parsed;
      }

      lastError = new Error("Empty resume content from generateText");
    } catch (error) {
      if (isLlmRateLimitError(error)) {
        throw new LlmRateLimitError();
      }
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Failed to generate resume content.");
}

export async function generateResumeContent(
  form: ProfileFormData,
  userId?: string,
): Promise<ResumeContent> {
  return generateResumeContentJson(form, userId);
}

export async function generateResumePdfFromProfile(
  form: ProfileFormData,
  userId?: string,
): Promise<Buffer> {
  const content = await generateResumeContent(form, userId);
  return renderResumePdfBuffer(content);
}
