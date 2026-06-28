import { createInsforgeServer } from "@/lib/insforge-server";
import { emptyProfileForm, profileRowToForm } from "@/lib/profile";
import type { ProfileFormData, ProfileRow } from "@/types";

export async function getProfileForUser(
  userId: string,
  email: string,
): Promise<{
  form: ProfileFormData;
  resumePdfUrl: string | null;
  wasComplete: boolean;
}> {
  const insforge = await createInsforgeServer();
  const { data, error } = await insforge.database
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("[profile-server/getProfileForUser]", error);
    return {
      form: emptyProfileForm(email),
      resumePdfUrl: null,
      wasComplete: false,
    };
  }

  if (!data) {
    return {
      form: emptyProfileForm(email),
      resumePdfUrl: null,
      wasComplete: false,
    };
  }

  const row = data as ProfileRow;

  return {
    form: profileRowToForm(row),
    resumePdfUrl: row.resume_pdf_url,
    wasComplete: row.is_complete,
  };
}
