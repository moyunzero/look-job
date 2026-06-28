import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { discoverJobs } from "@/agent/discovery";
import { getCurrentUser } from "@/lib/auth";
import { apiFailure, apiSuccess } from "@/lib/api-response";
import { LLM_RATE_LIMIT_USER_MESSAGE, LlmRateLimitError } from "@/lib/llm";
import { getProfileForUser } from "@/lib/profile-server";
import { createPostHogServer } from "@/lib/posthog-server";

type FindJobsBody = {
  jobTitle?: string;
  location?: string;
};

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return apiFailure("Sign in required", 401);
    }

    const body = (await request.json()) as FindJobsBody;
    const jobTitle = body.jobTitle?.trim() ?? "";
    const location = body.location?.trim() ?? "";

    if (!jobTitle) {
      return apiFailure("Enter a job title to search.", 400);
    }

    const { form } = await getProfileForUser(user.id, user.email);

    const posthog = createPostHogServer();
    posthog?.capture({
      distinctId: user.id,
      event: "job_search_started",
      properties: { userId: user.id, jobTitle, location },
    });
    await posthog?.shutdown();

    const result = await discoverJobs(jobTitle, location, form, user.id);

    if (!result.success) {
      const isRateLimit = result.error === "LLM rate limit exceeded.";
      const isLlm = result.error === "LLM is not configured.";
      const isProvider = !!result.error && /not configured/i.test(result.error);

      if (isRateLimit) {
        return NextResponse.json(
          { success: false, error: LLM_RATE_LIMIT_USER_MESSAGE, code: "llm_rate_limit" },
          { status: 429 },
        );
      }

      if (isProvider || isLlm) {
        return apiFailure(result.error ?? "Service unavailable.", 503);
      }

      return apiFailure(
        result.error ?? "Job search failed. Please try again.",
        500,
      );
    }

    revalidatePath("/find-jobs");

    return apiSuccess({
      totalFound: result.totalFound ?? 0,
      strongMatches: result.strongMatches ?? 0,
      runId: result.runId,
    });
  } catch (error) {
    console.error("[api/agent/find]", error);

    if (error instanceof LlmRateLimitError) {
      return NextResponse.json(
        { success: false, error: LLM_RATE_LIMIT_USER_MESSAGE, code: "llm_rate_limit" },
        { status: 429 },
      );
    }

    return apiFailure("Job search failed. Please try again.", 500);
  }
}
