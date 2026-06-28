import { createGroq } from "@ai-sdk/groq";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";
import {
  DEFAULT_LLM_MODEL,
  DEFAULT_LLM_PROVIDER,
  FALLBACK_LLM_MODEL,
  LLM_PROVIDER_PRESETS,
  OPENROUTER_DEFAULT_MODEL,
  OPENROUTER_FALLBACK_MODEL,
  type LlmProvider,
} from "@/lib/llm-defaults";
import { getUserLlmConfigForResolve } from "@/lib/llm-settings-server";

export type ResolvedLlmConfig = {
  provider: LlmProvider;
  model: string;
  apiKey: string;
  baseURL: string | undefined;
  source: "project" | "user";
};

function getProjectProvider(): LlmProvider {
  const raw = process.env.LLM_PROVIDER?.toLowerCase();
  if (
    raw === "groq" ||
    raw === "agnes" ||
    raw === "openai" ||
    raw === "openrouter"
  ) {
    return raw;
  }
  return DEFAULT_LLM_PROVIDER;
}

function getProjectBaseUrl(provider: LlmProvider): string | undefined {
  if (process.env.LLM_BASE_URL) {
    return process.env.LLM_BASE_URL;
  }
  return LLM_PROVIDER_PRESETS[provider].baseURL;
}

function defaultModelForProvider(provider: LlmProvider): string {
  if (provider === "openrouter") {
    return OPENROUTER_DEFAULT_MODEL;
  }
  return DEFAULT_LLM_MODEL;
}

function normalizeApiKey(rawKey: string | undefined): string | undefined {
  if (!rawKey) {
    return undefined;
  }
  if (rawKey.startsWith("ssk-or")) {
    return rawKey.slice(1);
  }
  return rawKey;
}

/**
 * Resolves LLM credentials for a request.
 * Phase B: checks user_llm_settings when userId is provided and use_custom is true.
 */
export async function resolveLlmConfig(
  userId?: string,
): Promise<ResolvedLlmConfig | null> {
  if (userId) {
    const userConfig = await getUserLlmConfigForResolve(userId);
    if (userConfig) {
      return {
        provider: userConfig.provider,
        model: userConfig.model,
        apiKey: userConfig.apiKey,
        baseURL: LLM_PROVIDER_PRESETS[userConfig.provider].baseURL,
        source: "user",
      };
    }
  }

  const apiKey = normalizeApiKey(process.env.LLM_API_KEY);
  if (!apiKey) {
    return null;
  }

  const provider = getProjectProvider();

  return {
    provider,
    model: process.env.LLM_MODEL ?? defaultModelForProvider(provider),
    apiKey,
    baseURL: getProjectBaseUrl(provider),
    source: "project",
  };
}

export function createLanguageModel(config: ResolvedLlmConfig): LanguageModel {
  if (config.provider === "groq") {
    return createGroq({ apiKey: config.apiKey })(config.model);
  }

  const client = createOpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
  });

  return client(config.model);
}

export function getFallbackModelId(): string {
  if (process.env.LLM_MODEL_FALLBACK) {
    return process.env.LLM_MODEL_FALLBACK;
  }

  const provider = getProjectProvider();
  if (provider === "openrouter") {
    return OPENROUTER_FALLBACK_MODEL;
  }

  return FALLBACK_LLM_MODEL;
}

export function isLlmConfigured(): boolean {
  return Boolean(process.env.LLM_API_KEY);
}

export class LlmRateLimitError extends Error {
  constructor() {
    super("LLM rate limit exceeded.");
    this.name = "LlmRateLimitError";
  }
}

export function isLlmRateLimitError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const record = error as Record<string, unknown>;

  if (record.statusCode === 429) {
    return true;
  }

  const message = error instanceof Error ? error.message : String(error);
  if (/rate limit/i.test(message)) {
    return true;
  }

  if (record.lastError) {
    return isLlmRateLimitError(record.lastError);
  }

  if (Array.isArray(record.errors)) {
    return record.errors.some(isLlmRateLimitError);
  }

  if (record.cause) {
    return isLlmRateLimitError(record.cause);
  }

  return false;
}

export const LLM_RATE_LIMIT_USER_MESSAGE =
  "AI rate limit reached on the project LLM key. Wait a few minutes and try again, or check your provider quota.";
