import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { apiFailure, apiSuccess } from "@/lib/api-response";
import { createInsforgeServer } from "@/lib/insforge-server";
import { getJobForUser } from "@/lib/jobs-server";
import { LLM_RATE_LIMIT_USER_MESSAGE, LlmRateLimitError } from "@/lib/llm";
import { getProfileForUser } from "@/lib/profile-server";
import { hasMinimumProfileForResume } from "@/lib/resume-generate";
import {
  tailoredResumeStoragePath,
  uploadResumePdf,
} from "@/lib/resume-storage";
import { generateTailoredResumePdf } from "@/lib/resume-tailor";

export async function POST(request: NextRequest) {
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

    const { form, resumePdfUrl } = await getProfileForUser(user.id, user.email ?? "");

    if (!resumePdfUrl) {
      return apiFailure(
        "Add or generate a base resume on your Profile page before tailoring.",
        400,
      );
    }

    if (!hasMinimumProfileForResume(form)) {
      return apiFailure(
        "Complete your profile (name plus skills or work experience) before tailoring.",
        400,
      );
    }

    const pdfBuffer = await generateTailoredResumePdf(form, job, user.id);
    const storagePath = tailoredResumeStoragePath(user.id, jobId);
    await uploadResumePdf(user.id, storagePath, pdfBuffer, "resume.pdf");

    const now = new Date().toISOString();
    const insforge = await createInsforgeServer();
    const { error: updateError } = await insforge.database
      .from("jobs")
      .update({ tailored_resume_at: now })
      .eq("id", jobId)
      .eq("user_id", user.id);

    if (updateError) {
      console.error("[api/resume/tailor] job update", updateError);
      return apiFailure("Resume saved but job update failed.", 500);
    }

    revalidatePath(`/find-jobs/${jobId}`);
    revalidatePath("/find-jobs");
    revalidatePath("/dashboard");

    return apiSuccess({
      downloadUrl: `/api/resume/download?jobId=${jobId}`,
      tailoredAt: now,
    });
  } catch (error) {
    console.error("[api/resume/tailor]", error);

    if (error instanceof LlmRateLimitError) {
      return NextResponse.json(
        { success: false, error: LLM_RATE_LIMIT_USER_MESSAGE, code: "llm_rate_limit" },
        { status: 429 },
      );
    }

    const message =
      error instanceof Error ? error.message : "Failed to tailor resume.";

    const status = message === "LLM is not configured." ? 503 : 400;

    return apiFailure(message, status);
  }
}
