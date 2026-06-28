"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import type { LlmProvider } from "@/lib/llm-defaults";
import { isByokProvider, saveUserLlmSettings } from "@/lib/llm-settings-server";

export async function saveLlmSettings(input: {
  useCustom: boolean;
  provider: string;
  model: string;
  apiKey?: string;
}): Promise<{ success: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "You must be signed in." };
  }

  const provider = input.provider as LlmProvider;
  if (input.useCustom && !isByokProvider(provider)) {
    return { success: false, error: "Unsupported provider." };
  }

  const result = await saveUserLlmSettings(user.id, {
    useCustom: input.useCustom,
    provider,
    model: input.model,
    apiKey: input.apiKey,
  });

  if (result.success) {
    revalidatePath("/settings");
  }

  return result;
}
