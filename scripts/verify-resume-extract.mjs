/**
 * Step 3 acceptance: resume text → structured profile via AI SDK (same path as production).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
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
    let value = trimmed.slice(eq + 1);
    if (key === "LLM_API_KEY" && value.startsWith("ssk-or")) {
      value = value.slice(1);
    }
    if (!process.env[key] || key.startsWith("LLM_")) {
      process.env[key] = value;
    }
  }
}

loadEnvLocal();

const SAMPLE_RESUME = `
Jane Developer
Email: jane@example.com | Phone: +1 555 987 6543 | San Francisco, CA
LinkedIn: linkedin.com/in/janedev | GitHub: github.com/janedev

SUMMARY
Frontend engineer with 5 years building React and Next.js products.

EXPERIENCE
Acme Corp — Senior Frontend Engineer (2021–Present)
- Built customer dashboard in React, TypeScript, Next.js
- Led migration to App Router and improved LCP by 30%

EDUCATION
State University — B.S. Computer Science, 2019

SKILLS
React, TypeScript, Next.js, Tailwind CSS, Node.js

SEEKING
Frontend Engineer, React Developer roles. Open to remote or hybrid.
`.trim();

const schema = z.object({
  fullName: z.string(),
  phone: z.string(),
  location: z.string(),
  currentTitle: z.string(),
  skills: z.array(z.string()),
  jobTitlesSeeking: z.array(z.string()),
});

const apiKey = process.env.LLM_API_KEY;
const model = process.env.LLM_MODEL ?? "openai/gpt-oss-20b";
const baseURL =
  process.env.LLM_BASE_URL ??
  (process.env.LLM_PROVIDER === "groq"
    ? "https://api.groq.com/openai/v1"
    : "https://openrouter.ai/api/v1");

if (!apiKey) {
  console.error("FAIL: LLM_API_KEY missing");
  process.exit(1);
}

console.log("Step 3 — resume extraction smoke test");
console.log("  model:", model);

const client = createOpenAI({ apiKey, baseURL });

try {
  const { object } = await generateObject({
    model: client(model),
    schema,
    temperature: 0.3,
    maxOutputTokens: 1500,
    system: "Extract resume fields accurately. Do not invent data.",
    prompt: `Extract from resume:\n\n${SAMPLE_RESUME}`,
  });

  const ok =
    object.fullName.length > 0 &&
    object.skills.length > 0 &&
    object.jobTitlesSeeking.length > 0;

  console.log("  extracted:", JSON.stringify(object, null, 2));
  if (!ok) {
    console.error("FAIL: missing expected fields");
    process.exit(1);
  }
  console.log("\nPASS — resume extraction schema OK");
} catch (error) {
  console.error("\nFAIL:", error instanceof Error ? error.message : error);
  process.exit(1);
}
