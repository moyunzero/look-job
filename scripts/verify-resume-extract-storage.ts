/**
 * Step 4 acceptance: download real resume from InsForge storage → PDF parse → LLM extract.
 * Mirrors app/api/resume/extract/route.ts without HTTP auth.
 */
import { execSync } from "node:child_process";
import { readFileSync, unlinkSync } from "node:fs";
import { resolve } from "node:path";
import { extractProfileFromPdfBuffer } from "../lib/resume-extract";

function loadEnvLocal() {
  const raw = readFileSync(resolve(process.cwd(), ".env.local"), "utf8");
  for (const line of raw.split("\n")) {
    if (!line.startsWith("LLM_")) continue;
    const i = line.indexOf("=");
    process.env[line.slice(0, i)] = line.slice(i + 1);
  }
}

function dbQuery(sql: string) {
  const out = execSync(
    `npx @insforge/cli db query ${JSON.stringify(sql)} --json`,
    { cwd: process.cwd(), encoding: "utf8" },
  );
  return JSON.parse(out) as { rows: { id: string; email: string }[] };
}

loadEnvLocal();

const email = process.argv[2] ?? "zero305747648@gmail.com";
const { rows } = dbQuery(
  `SELECT id, email FROM profiles WHERE email = '${email.replace(/'/g, "''")}' LIMIT 1`,
);

if (!rows?.length) {
  console.error(`FAIL: no profile for ${email}`);
  process.exit(1);
}

const user = rows[0];
const tmpPdf = resolve("/tmp", `lookjob-resume-${user.id}.pdf`);
const objectKey = `${user.id}/resume.pdf`;

console.log("Step 4 — storage PDF → extract");
console.log("  user:", user.email);
console.log("  object:", objectKey);

execSync(
  `npx @insforge/cli storage download --bucket resumes ${JSON.stringify(objectKey)} --output ${JSON.stringify(tmpPdf)}`,
  { cwd: process.cwd(), stdio: "inherit" },
);

const buffer = readFileSync(tmpPdf);
console.log("  pdf bytes:", buffer.length);

async function main() {
  const profile = await extractProfileFromPdfBuffer(
    buffer,
    user.email,
    user.id,
  );

  console.log(
    JSON.stringify(
      {
        fullName: profile.fullName,
        phone: profile.phone,
        location: profile.location,
        currentTitle: profile.currentTitle,
        skills: profile.skills?.slice(0, 6),
        jobTitlesSeeking: profile.jobTitlesSeeking,
      },
      null,
      2,
    ),
  );

  if (!profile.skills?.length && !profile.institution) {
    console.error("FAIL: missing expected fields from real resume");
    process.exit(1);
  }

  console.log("\nPASS — storage PDF → extractProfileFromPdfBuffer");
}

main()
  .catch((error) => {
    console.error("FAIL:", error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(() => {
    try {
      unlinkSync(tmpPdf);
    } catch {
      /* ignore */
    }
  });
