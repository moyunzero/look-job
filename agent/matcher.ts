import { generateObject, generateText } from "ai";
import type { z } from "zod";
import type { JobMatchResult } from "@/agent/types";
import {
  createLanguageModel,
  getFallbackModelId,
  isLlmRateLimitError,
  LlmRateLimitError,
  resolveLlmConfig,
} from "@/lib/llm";
import {
  batchJobMatchSchema,
  jobMatchSchema,
} from "@/lib/schemas/job-match";
import type { ProfileFormData } from "@/types";

const MAX_JOB_DESC_CHARS = 1200;

const SINGLE_MATCH_PROMPT = `Score how well this candidate fits the job posting.

Return:
- matchScore: integer 0-100
- matchReason: one concise paragraph
- matchedSkills: skills the candidate has that the job needs
- missingSkills: skills the job needs that the candidate lacks

Be realistic. Ground claims in the profile and job description only.`;

const BATCH_MATCH_PROMPT = `Score how well this candidate fits each job posting.

Return a matches array with exactly one entry per job, using jobIndex 0 through N-1.

For each match:
- matchScore: integer 0-100
- matchReason: one concise sentence (not a full paragraph)
- matchedSkills: skills the candidate has that the job needs
- missingSkills: skills the job needs that the candidate lacks

Be realistic. Ground claims in the profile and job descriptions only.`;

type JobInput = {
  title: string;
  company: string;
  description: string;
};

function profileSummary(profile: ProfileFormData): string {
  return JSON.stringify(
    {
      fullName: profile.fullName,
      currentTitle: profile.currentTitle,
      experienceLevel: profile.experienceLevel,
      yearsExperience: profile.yearsExperience,
      skills: profile.skills,
      industries: profile.industries,
      workExperience: profile.workExperience,
      jobTitlesSeeking: profile.jobTitlesSeeking,
    },
    null,
    2,
  );
}

function truncateDescription(text: string): string {
  if (text.length <= MAX_JOB_DESC_CHARS) {
    return text;
  }
  return `${text.slice(0, MAX_JOB_DESC_CHARS)}…`;
}

function extractJsonFromText(text: string): Record<string, unknown> {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  return JSON.parse(candidate) as Record<string, unknown>;
}

function hasMatchData(raw: Record<string, unknown>): boolean {
  return typeof raw.matchScore === "number" && raw.matchScore >= 0;
}

function formatJobsForPrompt(jobs: JobInput[]): string {
  return jobs
    .map(
      (job, index) =>
        `[${index}] ${job.title} at ${job.company}\n${truncateDescription(job.description)}`,
    )
    .join("\n\n");
}

function alignBatchMatches(
  jobCount: number,
  matches: Array<JobMatchResult & { jobIndex: number }>,
): JobMatchResult[] {
  const byIndex = new Map(
    matches.map((match) => [match.jobIndex, match] as const),
  );

  return Array.from({ length: jobCount }, (_, index) => {
    const match = byIndex.get(index);
    if (!match || !hasMatchData(match as unknown as Record<string, unknown>)) {
      throw new Error(`Missing match for job index ${index}`);
    }

    return {
      matchScore: match.matchScore,
      matchReason: match.matchReason,
      matchedSkills: match.matchedSkills,
      missingSkills: match.missingSkills,
    };
  });
}

async function runStructuredMatch<S extends z.ZodTypeAny>(
  llmConfig: NonNullable<Awaited<ReturnType<typeof resolveLlmConfig>>>,
  schema: S,
  system: string,
  prompt: string,
  maxOutputTokens: number,
  validate: (value: z.infer<S>) => boolean,
): Promise<z.infer<S>> {
  const models = [...new Set([llmConfig.model, getFallbackModelId()])];
  let lastError: unknown;

  for (const modelId of models) {
    try {
      const { object } = await generateObject({
        model: createLanguageModel({ ...llmConfig, model: modelId }),
        schema,
        temperature: 0.3,
        maxOutputTokens,
        maxRetries: 0,
        system,
        prompt,
      });

      if (validate(object as z.infer<S>)) {
        return object as z.infer<S>;
      }

      lastError = new Error("Empty match result from generateObject");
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
        temperature: 0.3,
        maxOutputTokens,
        maxRetries: 0,
        system: "Return only valid JSON matching the requested schema.",
        prompt,
      });

      const parsed = schema.parse(extractJsonFromText(text)) as z.infer<S>;
      if (validate(parsed)) {
        return parsed;
      }

      lastError = new Error("Empty match result from generateText");
    } catch (error) {
      if (isLlmRateLimitError(error)) {
        throw new LlmRateLimitError();
      }
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Failed to score jobs against profile.");
}

export async function scoreJobsAgainstProfile(
  profile: ProfileFormData,
  jobs: JobInput[],
  userId?: string,
): Promise<JobMatchResult[]> {
  if (jobs.length === 0) {
    return [];
  }

  const llmConfig = await resolveLlmConfig(userId);
  if (!llmConfig) {
    throw new Error("LLM is not configured.");
  }

  if (jobs.length === 1) {
    const single = await runStructuredMatch(
      llmConfig,
      jobMatchSchema,
      "You score job fit accurately for a job seeker.",
      `${SINGLE_MATCH_PROMPT}

Candidate profile:
${profileSummary(profile)}

Job title: ${jobs[0].title}
Company: ${jobs[0].company}

Job description:
${truncateDescription(jobs[0].description)}`,
      800,
      (value) => hasMatchData(value as unknown as Record<string, unknown>),
    );

    return [single];
  }

  const prompt = `${BATCH_MATCH_PROMPT}

Candidate profile:
${profileSummary(profile)}

Jobs (${jobs.length} total):
${formatJobsForPrompt(jobs)}`;

  const batch = await runStructuredMatch(
    llmConfig,
    batchJobMatchSchema,
    "You score job fit accurately for a job seeker. Return every job index.",
    prompt,
    Math.min(6000, 400 + jobs.length * 500),
    (value) => {
      const record = value as { matches?: unknown[] };
      return Array.isArray(record.matches) && record.matches.length > 0;
    },
  );

  return alignBatchMatches(jobs.length, batch.matches);
}

export async function scoreJobAgainstProfile(
  profile: ProfileFormData,
  job: JobInput,
  userId?: string,
): Promise<JobMatchResult> {
  const [match] = await scoreJobsAgainstProfile(profile, [job], userId);
  return match;
}
