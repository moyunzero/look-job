import { readFileSync } from "node:fs";
import { extractProfileFromResumeText } from "../lib/resume-extract";

for (const line of readFileSync(".env.local", "utf8").split("\n")) {
  if (!line.startsWith("LLM_")) continue;
  const i = line.indexOf("=");
  process.env[line.slice(0, i)] = line.slice(i + 1);
}

const text = `
Jane Developer
Phone: +1 555 987 6543 | San Francisco, CA
Frontend Engineer at Acme Corp since 2021. Built React and Next.js dashboards.
Skills: React, TypeScript, Next.js, Tailwind CSS
B.S. Computer Science, State University, 2019
Seeking Frontend Engineer and React Developer roles.
`.trim();

async function main() {
  const result = await extractProfileFromResumeText(text, "jane@example.com");

  console.log(
    JSON.stringify(
      {
        fullName: result.fullName,
        phone: result.phone,
        location: result.location,
        currentTitle: result.currentTitle,
        skills: result.skills,
        jobTitlesSeeking: result.jobTitlesSeeking,
      },
      null,
      2,
    ),
  );

  if (!result.fullName || result.skills.length === 0) {
    process.exit(1);
  }

  console.log("\nPASS — production extractProfileFromResumeText");
}

main().catch((error) => {
  console.error("FAIL:", error instanceof Error ? error.message : error);
  process.exit(1);
});
