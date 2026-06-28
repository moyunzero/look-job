import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { apiFailure, apiSuccess } from "@/lib/api-response";
import { addJobFromUrl } from "@/lib/job-from-url";
import { LLM_RATE_LIMIT_USER_MESSAGE, LlmRateLimitError } from "@/lib/llm";
import { getProfileForUser } from "@/lib/profile-server";

type FromUrlBody = {
  url?: string;
};

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return apiFailure("Sign in required", 401);
    }

    const body = (await request.json()) as FromUrlBody;
    const url = body.url?.trim() ?? "";

    if (!url) {
      return apiFailure("Enter a job posting URL.", 400);
    }

    const { form } = await getProfileForUser(user.id, user.email);
    const result = await addJobFromUrl(url, user.id, form);

    if (!result.success) {
      const status =
        result.error === "LLM is not configured."
          ? 503
          : result.error?.includes("Could not")
            ? 400
            : 500;
      return apiFailure(result.error ?? "Failed to add job from URL.", status);
    }

    revalidatePath("/find-jobs");
    revalidatePath("/dashboard");

    return apiSuccess({ jobId: result.jobId });
  } catch (error) {
    console.error("[api/jobs/from-url]", error);

    if (error instanceof LlmRateLimitError) {
      return NextResponse.json(
        { success: false, error: LLM_RATE_LIMIT_USER_MESSAGE, code: "llm_rate_limit" },
        { status: 429 },
      );
    }

    return apiFailure("Failed to add job from URL.", 500);
  }
}
