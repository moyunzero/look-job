import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { apiFailure, apiSuccess } from "@/lib/api-response";
import { getProfileForUser } from "@/lib/profile-server";
import { extractProfileFromPdfBuffer } from "@/lib/resume-extract";
import {
  resumeStorageKeyFromProfile,
  tryDownloadResumePdf,
} from "@/lib/resume-storage";
import { LLM_RATE_LIMIT_USER_MESSAGE, LlmRateLimitError } from "@/lib/llm";

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return apiFailure("Sign in required", 401);
    }

    const { resumePdfUrl } = await getProfileForUser(user.id, user.email);
    if (!resumePdfUrl) {
      return apiFailure(
        "Upload a resume before extracting profile data.",
        400,
      );
    }

    const storageKey = resumeStorageKeyFromProfile(user.id, resumePdfUrl);
    const fileBlob = await tryDownloadResumePdf(storageKey);

    if (!fileBlob) {
      return apiFailure(
        "Could not read uploaded resume. Please upload again.",
        400,
      );
    }

    const profile = await extractProfileFromPdfBuffer(
      fileBlob,
      user.email,
      user.id,
    );

    return apiSuccess({ profile });
  } catch (error) {
    console.error("[api/resume/extract]", error);

    if (error instanceof LlmRateLimitError) {
      return NextResponse.json(
        { success: false, error: LLM_RATE_LIMIT_USER_MESSAGE, code: "llm_rate_limit" },
        { status: 429 },
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : "Failed to extract profile from resume.";

    const status = message === "LLM is not configured." ? 503 : 400;

    return apiFailure(message, status);
  }
}
