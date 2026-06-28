import { decryptApiKey, encryptApiKey, isLlmEncryptionConfigured } from "@/lib/llm-crypto";
import type { LlmProvider } from "@/lib/llm-defaults";
import { createInsforgeServer } from "@/lib/insforge-server";

export type UserLlmSettingsPublic = {
  useCustom: boolean;
  provider: LlmProvider;
  model: string;
  hasApiKey: boolean;
};

export type UserLlmSettingsRow = {
  user_id: string;
  use_custom: boolean;
  provider: string | null;
  model: string | null;
  api_key: string | null;
};

const BYOK_PROVIDERS = new Set<LlmProvider>(["openrouter", "agnes", "openai"]);

export function isByokProvider(value: string): value is LlmProvider {
  return BYOK_PROVIDERS.has(value as LlmProvider);
}

export async function getUserLlmSettingsPublic(
  userId: string,
): Promise<UserLlmSettingsPublic> {
  const insforge = await createInsforgeServer();
  const { data } = await insforge.database
    .from("user_llm_settings")
    .select("use_custom, provider, model, api_key")
    .eq("user_id", userId)
    .maybeSingle();

  const row = data as UserLlmSettingsRow | null;
  const provider: LlmProvider =
    row?.provider && isByokProvider(row.provider) ? row.provider : "openrouter";

  return {
    useCustom: row?.use_custom ?? false,
    provider,
    model: row?.model ?? "",
    hasApiKey: Boolean(row?.api_key),
  };
}

export async function getUserLlmConfigForResolve(
  userId: string,
): Promise<{ provider: LlmProvider; model: string; apiKey: string } | null> {
  const insforge = await createInsforgeServer();
  const { data } = await insforge.database
    .from("user_llm_settings")
    .select("use_custom, provider, model, api_key")
    .eq("user_id", userId)
    .maybeSingle();

  const row = data as UserLlmSettingsRow | null;
  if (!row?.use_custom || !row.provider || !row.model || !row.api_key) {
    return null;
  }

  if (!isByokProvider(row.provider)) {
    return null;
  }

  if (!isLlmEncryptionConfigured()) {
    console.error("[llm-settings] BYOK row exists but LLM_ENCRYPTION_SECRET is missing");
    return null;
  }

  try {
    return {
      provider: row.provider,
      model: row.model,
      apiKey: decryptApiKey(row.api_key),
    };
  } catch (error) {
    console.error("[llm-settings/decrypt]", error);
    return null;
  }
}

export async function saveUserLlmSettings(
  userId: string,
  input: {
    useCustom: boolean;
    provider: LlmProvider;
    model: string;
    apiKey?: string;
  },
): Promise<{ success: boolean; error?: string }> {
  if (!input.useCustom) {
    const insforge = await createInsforgeServer();
    await insforge.database.from("user_llm_settings").upsert({
      user_id: userId,
      use_custom: false,
      provider: null,
      model: null,
      api_key: null,
    });
    return { success: true };
  }

  if (!isByokProvider(input.provider)) {
    return { success: false, error: "Unsupported provider." };
  }

  const model = input.model.trim();
  if (!model) {
    return { success: false, error: "Model ID is required for custom LLM." };
  }

  const insforge = await createInsforgeServer();
  const { data: existing } = await insforge.database
    .from("user_llm_settings")
    .select("api_key")
    .eq("user_id", userId)
    .maybeSingle();

  let encryptedKey = (existing as { api_key: string | null } | null)?.api_key ?? null;

  const newKey = input.apiKey?.trim();
  if (newKey) {
    if (!isLlmEncryptionConfigured()) {
      return {
        success: false,
        error: "Server encryption is not configured. Contact support or use the project default LLM.",
      };
    }
    encryptedKey = encryptApiKey(newKey);
  }

  if (!encryptedKey) {
    return { success: false, error: "API key is required when using a custom LLM." };
  }

  const { error } = await insforge.database.from("user_llm_settings").upsert({
    user_id: userId,
    use_custom: true,
    provider: input.provider,
    model,
    api_key: encryptedKey,
  });

  if (error) {
    console.error("[llm-settings/save]", error);
    return { success: false, error: "Failed to save settings." };
  }

  return { success: true };
}

export async function clearUserLlmSettings(userId: string): Promise<void> {
  const insforge = await createInsforgeServer();
  await insforge.database.from("user_llm_settings").delete().eq("user_id", userId);
}
