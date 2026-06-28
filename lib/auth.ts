import { createInsforgeServer } from "@/lib/insforge-server";

export async function getCurrentUser() {
  const insforge = await createInsforgeServer();
  const { data, error } = await insforge.auth.getCurrentUser();

  if (error) {
    return null;
  }

  return data?.user ?? null;
}
