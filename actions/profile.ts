"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { createInsforgeServer } from "@/lib/insforge-server";
import {
  baseResumeStoragePath,
  publicUrlForStorageKey,
  uploadResumePdf,
} from "@/lib/resume-storage";
import { saveProfileCore } from "@/lib/save-profile-core";
import type { ProfileFormData } from "@/types";

const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export async function saveProfile(
  form: ProfileFormData,
): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "You must be signed in to save your profile." };
    }

    const result = await saveProfileCore(user.id, user.email, form);

    if (!result.success) {
      return { success: false, error: result.error ?? "Failed to save profile." };
    }

    revalidatePath("/profile");
    revalidatePath("/dashboard");

    return { success: true };
  } catch (error) {
    console.error("[actions/profile/saveProfile]", error);
    return { success: false, error: "Failed to save profile. Please try again." };
  }
}

export async function uploadResume(
  formData: FormData,
): Promise<{ success: boolean; error?: string; fileName?: string }> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "You must be signed in to upload a resume." };
    }

    const file = formData.get("resume");
    if (!(file instanceof File)) {
      return { success: false, error: "Please select a PDF file." };
    }

    if (file.type !== "application/pdf") {
      return { success: false, error: "Only PDF files are supported." };
    }

    if (file.size > MAX_RESUME_BYTES) {
      return { success: false, error: "File must be 5MB or smaller." };
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const storagePath = baseResumeStoragePath(user.id);
    const insforge = await createInsforgeServer();

    const storageKey = await uploadResumePdf(user.id, storagePath, buffer, file.name);

    if (!storageKey) {
      return {
        success: false,
        error: "Resume could not be saved to storage.",
      };
    }

    const resumePdfUrl = await publicUrlForStorageKey(storageKey);

    if (!resumePdfUrl) {
      return {
        success: false,
        error: "Resume uploaded but URL could not be resolved.",
      };
    }

    const { data: existing } = await insforge.database
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (existing) {
      const { error: updateError } = await insforge.database
        .from("profiles")
        .update({ resume_pdf_url: resumePdfUrl })
        .eq("id", user.id);

      if (updateError) {
        console.error("[actions/profile/uploadResume]", updateError);
        return {
          success: false,
          error: "Resume uploaded but profile update failed.",
        };
      }
    } else {
      const { error: insertError } = await insforge.database
        .from("profiles")
        .insert([
          {
            id: user.id,
            email: user.email,
            resume_pdf_url: resumePdfUrl,
            is_complete: false,
          },
        ]);

      if (insertError) {
        console.error("[actions/profile/uploadResume]", insertError);
        return {
          success: false,
          error: "Resume uploaded but profile update failed.",
        };
      }
    }

    revalidatePath("/profile");

    return { success: true, fileName: file.name };
  } catch (error) {
    console.error("[actions/profile/uploadResume]", error);
    return { success: false, error: "Failed to upload resume. Please try again." };
  }
}
