import { scoreJobsAgainstProfile } from "@/agent/matcher";
import type { DiscoverJobsResult } from "@/agent/types";
import { logAgentMessage } from "@/lib/agent-logs";
import { fetchJobsFromAdzuna } from "@/lib/adzuna";
import { fetchJobsFromRemoteOk } from "@/lib/remoteok";
import { LlmRateLimitError } from "@/lib/llm";
import { createInsforgeServer } from "@/lib/insforge-server";
import { jobDedupeKey } from "@/lib/jobs";
import { createPostHogServer } from "@/lib/posthog-server";
import type { ExternalJob } from "@/types";
import type { ProfileFormData } from "@/types";

import { MATCH_THRESHOLD } from "@/lib/utils";

/**
 * Currently active providers. Adding a new source:
 * 1. Implement fetchJobsFromXxx in lib/ returning ExternalJob[]
 * 2. Add the fetcher here.
 */
const PROVIDER_FETCHERS: Array<
  (jobTitle: string, location: string) => Promise<ExternalJob[]>
> = [fetchJobsFromAdzuna, fetchJobsFromRemoteOk];

function toJobInsert(
  userId: string,
  runId: string,
  job: ExternalJob,
  match: {
    matchScore: number;
    matchReason: string;
    matchedSkills: string[];
    missingSkills: string[];
  },
) {
  return {
    user_id: userId,
    run_id: runId,
    source: "search" as const,
    provider: job.provider,
    source_url: job.url,
    external_apply_url: job.url,
    title: job.title,
    company: job.company,
    location: job.location,
    salary: job.salary ?? null,
    job_type: job.jobType ?? "fulltime",
    about_role: job.description,
    match_score: match.matchScore,
    match_reason: match.matchReason,
    matched_skills: match.matchedSkills,
    missing_skills: match.missingSkills,
    found_at: new Date().toISOString(),
  };
}

function dedupeExternalJobs(jobs: ExternalJob[]): ExternalJob[] {
  const seen = new Set<string>();
  const out: ExternalJob[] = [];
  for (const j of jobs) {
    const key = jobDedupeKey(j.title, j.company);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(j);
  }
  return out;
}

type ExistingJobIndex = {
  keys: Set<string>;
  urls: Set<string>;
};

async function loadExistingJobIndex(
  insforge: Awaited<ReturnType<typeof createInsforgeServer>>,
  userId: string,
): Promise<ExistingJobIndex> {
  const { data, error } = await insforge.database
    .from("jobs")
    .select("title, company, source_url")
    .eq("user_id", userId);

  if (error) {
    console.error("[agent/discovery/loadExistingJobIndex]", error);
    return { keys: new Set(), urls: new Set() };
  }

  const keys = new Set<string>();
  const urls = new Set<string>();
  for (const row of data ?? []) {
    const title = (row as { title?: string }).title ?? "";
    const company = (row as { company?: string }).company ?? "";
    const sourceUrl = (row as { source_url?: string | null }).source_url;
    keys.add(jobDedupeKey(title, company));
    if (sourceUrl) {
      urls.add(sourceUrl);
    }
  }
  return { keys, urls };
}

function isAlreadySaved(job: ExternalJob, existing: ExistingJobIndex): boolean {
  if (job.url && existing.urls.has(job.url)) {
    return true;
  }
  return existing.keys.has(jobDedupeKey(job.title, job.company));
}

async function failRun(
  userId: string,
  runId: string,
  message: string,
): Promise<void> {
  const insforge = await createInsforgeServer();
  await insforge.database
    .from("agent_runs")
    .update({
      status: "failed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", runId)
    .eq("user_id", userId);

  await logAgentMessage(userId, runId, message, "error");
}

export async function discoverJobs(
  jobTitle: string,
  location: string,
  profile: ProfileFormData,
  userId: string,
): Promise<DiscoverJobsResult> {
  const insforge = await createInsforgeServer();
  const posthog = createPostHogServer();

  const { data: runRow, error: runError } = await insforge.database
    .from("agent_runs")
    .insert([
      {
        user_id: userId,
        status: "running",
        job_title_searched: jobTitle,
        location_searched: location,
        jobs_found: 0,
      },
    ])
    .select("id")
    .single();

  if (runError || !runRow?.id) {
    console.error("[agent/discovery/discoverJobs] create run", runError);
    return { success: false, error: "Could not start job search." };
  }

  const runId = runRow.id as string;

  try {
    await logAgentMessage(
      userId,
      runId,
      `Searching for "${jobTitle}" in ${location || "any location"}.`,
      "info",
    );

    // Pull from all providers (errors isolated per provider)
    const rawCollections = await Promise.allSettled(
      PROVIDER_FETCHERS.map((fetcher) => fetcher(jobTitle, location)),
    );

    let allJobs: ExternalJob[] = [];
    for (let i = 0; i < rawCollections.length; i += 1) {
      const r = rawCollections[i];
      if (r.status === "fulfilled") {
        allJobs = allJobs.concat(r.value);
      } else {
        await logAgentMessage(
          userId,
          runId,
          `Provider fetch failed (index ${i}): ${r.reason instanceof Error ? r.reason.message : "unknown"}`,
          "warning",
        );
      }
    }

    if (allJobs.length === 0) {
      await insforge.database
        .from("agent_runs")
        .update({
          status: "completed",
          jobs_found: 0,
          completed_at: new Date().toISOString(),
        })
        .eq("id", runId);

      await logAgentMessage(userId, runId, "No jobs returned from any provider.", "info");

      return { success: true, totalFound: 0, strongMatches: 0, runId };
    }

    const uniqueJobs = dedupeExternalJobs(allJobs);
    const existing = await loadExistingJobIndex(insforge, userId);
    const newJobs = uniqueJobs.filter((job) => !isAlreadySaved(job, existing));
    const skippedDuplicates = uniqueJobs.length - newJobs.length;

    if (skippedDuplicates > 0) {
      await logAgentMessage(
        userId,
        runId,
        `Skipped ${skippedDuplicates} duplicate job${skippedDuplicates === 1 ? "" : "s"} already in your list.`,
        "info",
      );
    }

    if (newJobs.length === 0) {
      await insforge.database
        .from("agent_runs")
        .update({
          status: "completed",
          jobs_found: 0,
          completed_at: new Date().toISOString(),
        })
        .eq("id", runId);

      await logAgentMessage(
        userId,
        runId,
        skippedDuplicates > 0
          ? "All matching jobs are already in your list."
          : "No jobs returned from any provider.",
        "info",
      );

      return { success: true, totalFound: 0, strongMatches: 0, runId };
    }

    let savedCount = 0;
    let strongMatches = 0;

    const jobInputs = newJobs.map((j) => ({
      title: j.title,
      company: j.company,
      description: j.description,
    }));

    // Chunked scoring with the same rate limit resilience as before
    const SCORING_CHUNK_SIZE = 8;
    const CHUNK_DELAY_MS = 400;

    const matches: Awaited<ReturnType<typeof scoreJobsAgainstProfile>> = [];
    let rateLimited = false;

    const createFallbackMatch = (reason: string) => ({
      matchScore: 40,
      matchReason: reason,
      matchedSkills: [] as string[],
      missingSkills: [] as string[],
    });

    for (let start = 0; start < jobInputs.length; start += SCORING_CHUNK_SIZE) {
      const chunk = jobInputs.slice(start, start + SCORING_CHUNK_SIZE);
      if (chunk.length === 0) break;

      if (rateLimited) {
        matches.push(
          ...chunk.map(() =>
            createFallbackMatch(
              "AI scoring paused due to rate limit. Re-run search later for accurate matches.",
            ),
          ),
        );
        continue;
      }

      try {
        const chunkMatches = await scoreJobsAgainstProfile(profile, chunk, userId);
        matches.push(...chunkMatches);
      } catch (error) {
        if (error instanceof LlmRateLimitError) {
          rateLimited = true;
          await logAgentMessage(
            userId,
            runId,
            `LLM rate limit hit after ${matches.length} scored jobs. Using fallback scores for remaining jobs.`,
            "warning",
          );
        } else {
          await logAgentMessage(
            userId,
            runId,
            `Scoring chunk failed: ${error instanceof Error ? error.message : "unknown"}. Using fallback scores.`,
            "warning",
          );
        }

        matches.push(
          ...chunk.map(() =>
            createFallbackMatch(
              rateLimited
                ? "AI scoring paused due to rate limit. Re-run search later for accurate matches."
                : "AI scoring temporarily unavailable for this job; using neutral match score.",
            ),
          ),
        );
      }

      const moreChunks = start + SCORING_CHUNK_SIZE < jobInputs.length;
      if (moreChunks) {
        await new Promise((resolve) => setTimeout(resolve, CHUNK_DELAY_MS));
      }
    }

    for (let index = 0; index < newJobs.length; index += 1) {
      const job = newJobs[index];
      const match = matches[index] ?? createFallbackMatch("No match data; neutral score assigned.");

      try {
        const { data: inserted, error: insertError } = await insforge.database
          .from("jobs")
          .insert([toJobInsert(userId, runId, job, match)])
          .select("id")
          .single();

        if (insertError) {
          console.error("[agent/discovery/discoverJobs] insert job", insertError);
          await logAgentMessage(
            userId,
            runId,
            `Failed to save ${job.title} at ${job.company}.`,
            "warning",
          );
          continue;
        }

        savedCount += 1;
        if (match.matchScore >= MATCH_THRESHOLD) {
          strongMatches += 1;
        }

        posthog?.capture({
          distinctId: userId,
          event: "job_found",
          properties: {
            userId,
            source: "search",
            provider: job.provider,
            matchScore: match.matchScore,
            jobId: inserted?.id,
          },
        });

        const logSuffix = rateLimited && match.matchScore === 40 ? " (fallback)" : "";
        await logAgentMessage(
          userId,
          runId,
          `Saved ${job.title} at ${job.company} (${match.matchScore}% match)${logSuffix}.`,
          "success",
          inserted?.id as string | undefined,
        );
      } catch (error) {
        console.error("[agent/discovery/discoverJobs] save", error);
        await logAgentMessage(
          userId,
          runId,
          `Could not save ${job.title}: ${error instanceof Error ? error.message : "unknown error"}`,
          "warning",
        );
      }
    }

    await posthog?.shutdown();

    await insforge.database
      .from("agent_runs")
      .update({
        status: "completed",
        jobs_found: savedCount,
        completed_at: new Date().toISOString(),
      })
      .eq("id", runId);

    await logAgentMessage(
      userId,
      runId,
      `Search complete — saved ${savedCount} job${savedCount === 1 ? "" : "s"}.`,
      "success",
    );

    return {
      success: true,
      totalFound: savedCount,
      strongMatches,
      runId,
    };
  } catch (error) {
    await posthog?.shutdown();

    if (error instanceof LlmRateLimitError) {
      await failRun(userId, runId, "LLM rate limit exceeded during job scoring.");
      return { success: false, error: "LLM rate limit exceeded.", runId };
    }

    const message =
      error instanceof Error ? error.message : "Job discovery failed.";

    console.error("[agent/discovery/discoverJobs]", error);
    await failRun(userId, runId, message);

    return { success: false, error: message, runId };
  }
}
