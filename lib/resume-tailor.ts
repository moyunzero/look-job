import { generateObject, generateText } from "ai";
import {
  createLanguageModel,
  getFallbackModelId,
  isLlmRateLimitError,
  LlmRateLimitError,
  resolveLlmConfig,
} from "@/lib/llm";
import { renderResumePdfBuffer } from "@/lib/resume-pdf-document";
import { profileToPrompt } from "@/lib/resume-generate";
import {
  resumeContentSchema,
  type ResumeContent,
} from "@/lib/schemas/resume-content";
import type { JobRow, ProfileFormData } from "@/types";

const TAILOR_PROMPT = `You are a professional resume writer tailoring a resume for ONE specific job application.

Rules:
- Emphasize experience, skills, and summary angles that match this role and company.
- Rewrite bullets to mirror relevant keywords from the job description when truthful.
- Address matched skills prominently; do not claim missing skills the candidate lacks.
- Do not invent employers, degrees, or contact details not in the profile.
- summary: 2–3 sentences targeted at this role.
- experience.bullets: max 4 per role, action-oriented.
- skills: up to 14, ordered by relevance to this job.
- dateRange: "YYYY.MM – YYYY.MM" or "YYYY.MM – Present".
- Keep content concise enough for a single-page resume.
- Return a single JSON object only.`;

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

function jobToPrompt(job: JobRow): string {
  const research = job.company_research as Record<string, unknown> | null;
  return JSON.stringify(
    {
      title: job.title,
      company: job.company,
      location: job.location,
      aboutRole: job.about_role,
      requirements: job.requirements,
      responsibilities: job.responsibilities,
      matchedSkills: job.matched_skills,
      missingSkills: job.missing_skills,
      matchReason: job.match_reason,
      companyOverview:
        typeof research?.companyOverview === "string" ? research.companyOverview : null,
      techStack: Array.isArray(research?.techStack) ? research.techStack : null,
      whyThisRole:
        typeof research?.whyThisRole === "string" ? research.whyThisRole : null,
    },
    null,
    2,
  );
}

async function generateTailoredContent(
  form: ProfileFormData,
  job: JobRow,
  userId?: string,
): Promise<ResumeContent> {
  const llmConfig = await resolveLlmConfig(userId);
  if (!llmConfig) {
    throw new Error("LLM is not configured.");
  }

  const models = [...new Set([llmConfig.model, getFallbackModelId()])];
  const prompt = `${TAILOR_PROMPT}\n\nCandidate profile:\n${profileToPrompt(form)}\n\nTarget job:\n${jobToPrompt(job)}`;
  let lastError: unknown;

  for (const modelId of models) {
    try {
      const { object } = await generateObject({
        model: createLanguageModel({ ...llmConfig, model: modelId }),
        schema: resumeContentSchema,
        temperature: 0.5,
        maxOutputTokens: 2000,
        maxRetries: 0,
        system:
          "You tailor resume content for a specific job into the provided schema. Be accurate.",
        prompt,
      });

      if (hasResumeContent(object as unknown as Record<string, unknown>)) {
        return object;
      }

      lastError = new Error("Empty tailored resume content");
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
        temperature: 0.5,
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

      lastError = new Error("Empty tailored resume content");
    } catch (error) {
      if (isLlmRateLimitError(error)) {
        throw new LlmRateLimitError();
      }
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Failed to tailor resume.");
}

export async function generateTailoredResumePdf(
  form: ProfileFormData,
  job: JobRow,
  userId?: string,
): Promise<Buffer> {
  const content = await generateTailoredContent(form, job, userId);
  return renderResumePdfBuffer(content);
}
