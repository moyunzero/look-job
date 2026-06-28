/**
 * Default models for LookJob when LLM_PROVIDER=groq.
 *
 * openai/gpt-oss-20b — Groq strict JSON Schema (generateObject); verified for
 * resume extract, job match, resume generate.
 * openai/gpt-oss-120b — same strict mode, higher quality fallback.
 *
 * llama-3.3-70b-versatile — JSON mode only on Groq; not for generateObject.
 * qwen/qwen3-32b — optional for Chinese-heavy workloads (no strict schema).
 *
 * OpenRouter presets: LLM_PROVIDER=openrouter (free tier).
 */
export const DEFAULT_LLM_PROVIDER = "groq";

export const DEFAULT_LLM_MODEL = "openai/gpt-oss-20b";
export const FALLBACK_LLM_MODEL = "openai/gpt-oss-120b";

/** Optional: set LLM_MODEL_FALLBACK=qwen/qwen3-32b for Chinese resumes */
export const GROQ_CHINESE_FALLBACK_MODEL = "qwen/qwen3-32b";

export const OPENROUTER_DEFAULT_MODEL = "openai/gpt-oss-20b:free";
export const OPENROUTER_FALLBACK_MODEL = "nvidia/nemotron-3-super-120b-a12b:free";

export const LLM_PROVIDER_PRESETS = {
  groq: {
    baseURL: undefined,
  },
  openrouter: {
    baseURL: "https://openrouter.ai/api/v1",
  },
  agnes: {
    baseURL: "https://apihub.agnes-ai.com/v1",
  },
  openai: {
    baseURL: undefined,
  },
} as const;

export type LlmProvider = keyof typeof LLM_PROVIDER_PRESETS;
