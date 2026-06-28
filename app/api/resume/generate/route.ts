import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { apiFailure } from "@/lib/api-response";
import { createInsforgeServer } from "@/lib/insforge-server";
import { LLM_RATE_LIMIT_USER_MESSAGE, LlmRateLimitError } from "@/lib/llm";
import { getProfileForUser } from "@/lib/profile-server";
import {
  generateResumePdfFromProfile,
  hasMinimumProfileForResume,
} from "@/lib/resume-generate";
import {
  baseResumeStoragePath,
  publicUrlForStorageKey,
  uploadResumePdf,
} from "@/lib/resume-storage";
import type { ProfileFormData } from "@/types";

function formFromBody(
  body: ProfileFormData,
  email: string,
): ProfileFormData {
  return { ...body, email };
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return apiFailure("Sign in required", 401);
    }

    const body = (await request.json().catch(() => ({}))) as {
      form?: ProfileFormData;
    };

    const { form: savedForm } = await getProfileForUser(user.id, user.email);
    const form = body.form
      ? formFromBody(body.form, user.email ?? savedForm.email)
      : savedForm;

    if (!hasMinimumProfileForResume(form)) {
      return apiFailure(
        "Add your name plus skills or work experience, then try again.",
        400,
      );
    }

    const pdfBuffer = await generateResumePdfFromProfile(form, user.id);
    const storagePath = baseResumeStoragePath(user.id);
    const storageKey = await uploadResumePdf(user.id, storagePath, pdfBuffer);

    const resumePdfUrl = storageKey
      ? ((await publicUrlForStorageKey(storageKey)) ?? "stored")
      : "generated";

    const insforge = await createInsforgeServer();
    await insforge.database
      .from("profiles")
      .update({ resume_pdf_url: resumePdfUrl })
      .eq("id", user.id);

    revalidatePath("/profile");

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="resume.pdf"',
        "Cache-Control": "no-store",
        "X-Resume-Stored": storageKey ? "1" : "0",
      },
    });
  } catch (error) {
    console.error("[api/resume/generate]", error);

    if (error instanceof LlmRateLimitError) {
      return NextResponse.json(
        { success: false, error: LLM_RATE_LIMIT_USER_MESSAGE, code: "llm_rate_limit" },
        { status: 429 },
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : "Failed to generate resume from profile.";

    const status = message === "LLM is not configured." ? 503 : 400;

    return apiFailure(message, status);
  }
}
