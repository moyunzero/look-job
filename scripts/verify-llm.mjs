/**
 * Step 1–2 acceptance: LLM env + generateObject smoke test.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAI } from "@ai-sdk/openai";
import { generateObject } from "ai";
import { z } from "zod";

function loadEnvLocal() {
  const path = resolve(process.cwd(), ".env.local");
  const raw = readFileSync(path, "utf8");
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq);
    const value = trimmed.slice(eq + 1);
    if (!process.env[key] || key.startsWith("LLM_")) {
      process.env[key] = value;
    }
  }
}

loadEnvLocal();

const provider = process.env.LLM_PROVIDER ?? "groq";
const apiKey = process.env.LLM_API_KEY?.startsWith("ssk-or")
  ? process.env.LLM_API_KEY.slice(1)
  : process.env.LLM_API_KEY;
const model =
  process.env.LLM_MODEL ??
  (provider === "openrouter"
    ? "openai/gpt-oss-20b:free"
    : "openai/gpt-oss-20b");
const baseURL =
  process.env.LLM_BASE_URL ??
  (provider === "openrouter" ? "https://openrouter.ai/api/v1" : undefined);

if (!apiKey) {
  console.error("FAIL: LLM_API_KEY missing in .env.local");
  process.exit(1);
}

console.log("Step 1 — env");
console.log("  provider:", provider);
console.log("  model:", model);
console.log("  baseURL:", baseURL ?? "(provider default)");
console.log(
  "  apiKey:",
  apiKey.startsWith("gsk_")
    ? "set (Groq format)"
    : apiKey.startsWith("sk-or") || apiKey.startsWith("ssk-or")
      ? "set (OpenRouter format)"
      : "set",
);

const languageModel =
  provider === "groq"
    ? createGroq({ apiKey })(model)
    : createOpenAI({ apiKey, baseURL })(model);

console.log("\nStep 2 — generateObject smoke test");

try {
  const { object } = await generateObject({
    model: languageModel,
    schema: z.object({
      score: z.number(),
      reason: z.string(),
    }),
    temperature: 0.3,
    maxOutputTokens: 256,
    prompt:
      "Score React dev fit for Frontend Engineer role 0-100 with one sentence reason.",
  });

  console.log("  OK:", JSON.stringify(object));
  console.log("\nPASS — LLM connectivity verified");
} catch (error) {
  console.error("\nFAIL — LLM call failed:");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
