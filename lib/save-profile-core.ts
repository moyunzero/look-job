import { createInsforgeServer } from "@/lib/insforge-server";
import {
  calculateProfileCompletion,
  profileFormToRow,
} from "@/lib/profile";
import { getProfileForUser } from "@/lib/profile-server";
import { createPostHogServer } from "@/lib/posthog-server";
import type { ProfileFormData } from "@/types";

export type SaveProfileResult = {
  success: boolean;
  error?: string;
  isComplete?: boolean;
  posthogSent?: boolean;
  wasComplete?: boolean;
};

export async function saveProfileCore(
  userId: string,
  email: string,
  form: ProfileFormData,
): Promise<SaveProfileResult> {
  const { resumePdfUrl, wasComplete } = await getProfileForUser(userId, email);
  const completion = calculateProfileCompletion(form);
  const row = profileFormToRow(
    userId,
    { ...form, email },
    completion.isComplete,
    resumePdfUrl,
  );

  const insforge = await createInsforgeServer();
  const { data: existing } = await insforge.database
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();

  const dbError = existing
    ? (
        await insforge.database.from("profiles").update(row).eq("id", userId)
      ).error
    : (await insforge.database.from("profiles").insert([row])).error;

  if (dbError) {
    console.error("[save-profile-core]", dbError);
    return { success: false, error: "Failed to save profile." };
  }

  let posthogSent = false;

  if (completion.isComplete && !wasComplete) {
    const posthog = createPostHogServer();
    if (posthog) {
      posthog.capture({
        distinctId: userId,
        event: "profile_completed",
        properties: { userId },
      });
      await posthog.shutdown();
      posthogSent = true;
    }
  }

  return {
    success: true,
    isComplete: completion.isComplete,
    posthogSent,
    wasComplete,
  };
}
