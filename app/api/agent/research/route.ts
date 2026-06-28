import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { apiFailure, apiSuccess } from "@/lib/api-response";
import { researchCompanyForJob } from "@/agent/research";

type ResearchBody = {
  jobId?: string;
};

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return apiFailure("Sign in required", 401);
    }

    const body = (await request.json()) as ResearchBody;
    const jobId = body.jobId?.trim();

    if (!jobId) {
      return apiFailure("jobId is required.", 400);
    }

    const result = await researchCompanyForJob(jobId, user.id);

    if (!result.success) {
      return apiFailure(
        result.error ?? "Company research failed.",
        500,
      );
    }

    revalidatePath(`/find-jobs/${jobId}`);

    return apiSuccess({ research: result.research });
  } catch (error) {
    console.error("[api/agent/research]", error);
    return apiFailure("Company research failed. Please try again.", 500);
  }
}
