import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { apiFailure, apiSuccess } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth";
import { createInsforgeServer } from "@/lib/insforge-server";
import { getJobForUser } from "@/lib/jobs-server";
import { LLM_RATE_LIMIT_USER_MESSAGE, LlmRateLimitError } from "@/lib/llm";
import { createPostHogServer } from "@/lib/posthog-server";
import { getProfileForUser } from "@/lib/profile-server";
import { hasMinimumProfileForResume } from "@/lib/resume-generate";
import {
  tailoredResumeStoragePath,
  uploadResumePdf,
} from "@/lib/resume-storage";
import { generateTailoredResumePdf } from "@/lib/resume-tailor";

async function ensureTailoredResume(
  userId: string,
  email: string | undefined,
  jobId: string,
): Promise<{ error?: string; status?: number }> {
  const job = await getJobForUser(userId, jobId);
  if (!job) {
    return { error: "Job not found.", status: 404 };
  }

  if (job.tailored_resume_at) {
    return {};
  }

  const { form, resumePdfUrl } = await getProfileForUser(userId, email ?? "");

  if (!resumePdfUrl) {
    return {
      error: "Add or generate a base resume on your Profile page first.",
      status: 400,
    };
  }

  if (!hasMinimumProfileForResume(form)) {
    return {
      error: "Complete your profile before applying.",
      status: 400,
    };
  }

  const pdfBuffer = await generateTailoredResumePdf(form, job, userId);
  const storagePath = tailoredResumeStoragePath(userId, jobId);
  await uploadResumePdf(userId, storagePath, pdfBuffer, "resume.pdf");

  const now = new Date().toISOString();
  const insforge = await createInsforgeServer();
  await insforge.database
    .from("jobs")
    .update({ tailored_resume_at: now })
    .eq("id", jobId)
    .eq("user_id", userId);

  return {};
}

export async function POST(request: NextRequest) {
  const posthog = createPostHogServer();

  try {
    const user = await getCurrentUser();
    if (!user) {
      return apiFailure("Sign in required", 401);
    }

    const body = (await request.json()) as { jobId?: string };
    const jobId = body.jobId?.trim();
    if (!jobId) {
      return apiFailure("jobId is required.", 400);
    }

    const job = await getJobForUser(user.id, jobId);
    if (!job) {
      return apiFailure("Job not found.", 404);
    }

    const applyUrl = job.external_apply_url || job.source_url;
    if (!applyUrl) {
      return apiFailure("No application link available for this job.", 400);
    }

    const tailorResult = await ensureTailoredResume(user.id, user.email, jobId);
    if (tailorResult.error) {
      return apiFailure(
        tailorResult.error,
        tailorResult.status ?? 400,
      );
    }

    const now = new Date().toISOString();
    const insforge = await createInsforgeServer();
    const { error: updateError } = await insforge.database
      .from("jobs")
      .update({ applied_at: now })
      .eq("id", jobId)
      .eq("user_id", user.id);

    if (updateError) {
      console.error("[api/jobs/apply] update", updateError);
      return apiFailure("Could not record application.", 500);
    }

    posthog?.capture({
      distinctId: user.id,
      event: "job_applied",
      properties: { userId: user.id, jobId, company: job.company },
    });
    await posthog?.shutdown();

    revalidatePath(`/find-jobs/${jobId}`);
    revalidatePath("/find-jobs");
    revalidatePath("/dashboard");

    return apiSuccess({
      applyUrl,
      downloadUrl: `/api/resume/download?jobId=${jobId}`,
      appliedAt: now,
    });
  } catch (error) {
    console.error("[api/jobs/apply]", error);

    if (error instanceof LlmRateLimitError) {
      return NextResponse.json(
        { success: false, error: LLM_RATE_LIMIT_USER_MESSAGE, code: "llm_rate_limit" },
        { status: 429 },
      );
    }

    const message =
      error instanceof Error ? error.message : "Failed to prepare application.";

    const status = message === "LLM is not configured." ? 503 : 400;

    return apiFailure(message, status);
  }
}
