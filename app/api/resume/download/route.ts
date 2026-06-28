import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createInsforgeServer } from "@/lib/insforge-server";
import { getJobForUser } from "@/lib/jobs-server";
import { getProfileForUser } from "@/lib/profile-server";
import {
  generateResumePdfFromProfile,
  hasMinimumProfileForResume,
} from "@/lib/resume-generate";
import {
  baseResumeStoragePath,
  publicUrlForStorageKey,
  resumeStorageKeyFromProfile,
  tailoredResumeStoragePath,
  tryDownloadResumePdf,
  uploadResumePdf,
} from "@/lib/resume-storage";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    const jobId = request.nextUrl.searchParams.get("jobId");
    let fileName = "resume.pdf";
    let buffer: Buffer | null = null;

    if (jobId) {
      const job = await getJobForUser(user.id, jobId);
      if (!job) {
        return NextResponse.json({ error: "Job not found." }, { status: 404 });
      }
      if (!job.tailored_resume_at) {
        return NextResponse.json(
          { error: "No tailored resume for this job yet." },
          { status: 404 },
        );
      }
      const storagePath = tailoredResumeStoragePath(user.id, jobId);
      const safeCompany = job.company.replace(/[^\w.-]+/g, "-").slice(0, 40);
      fileName = `${safeCompany}-resume.pdf`;
      buffer = await tryDownloadResumePdf(storagePath);
      if (!buffer) {
        return NextResponse.json(
          { error: "Tailored resume file not found." },
          { status: 404 },
        );
      }
    } else {
      const { form, resumePdfUrl } = await getProfileForUser(
        user.id,
        user.email ?? "",
      );
      const storageKey = resumeStorageKeyFromProfile(user.id, resumePdfUrl);
      buffer = await tryDownloadResumePdf(storageKey);

      if (!buffer) {
        if (!hasMinimumProfileForResume(form)) {
          return NextResponse.json(
            { error: "Generate a resume from your profile first." },
            { status: 404 },
          );
        }
        buffer = await generateResumePdfFromProfile(form, user.id);
        const newKey = await uploadResumePdf(
          user.id,
          baseResumeStoragePath(user.id),
          buffer,
        );
        const resumePdfUrl = newKey
          ? await publicUrlForStorageKey(newKey)
          : null;
        if (resumePdfUrl) {
          const insforge = await createInsforgeServer();
          await insforge.database
            .from("profiles")
            .update({ resume_pdf_url: resumePdfUrl })
            .eq("id", user.id);
        }
      }
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    });
  } catch (error) {
    console.error("[api/resume/download]", error);
    return NextResponse.json(
      { error: "Could not download resume. Generate or tailor one first." },
      { status: 404 },
    );
  }
}
