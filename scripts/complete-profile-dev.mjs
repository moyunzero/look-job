/**
 * Dev automation: fill all required profile fields, set is_complete=true,
 * and fire PostHog profile_completed when transitioning incomplete → complete.
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PostHog } from "posthog-node";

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
    if (!process.env[key]) process.env[key] = value;
  }
}

function dbQuery(sql) {
  const out = execSync(`npx @insforge/cli db query ${JSON.stringify(sql)} --json`, {
    cwd: process.cwd(),
    encoding: "utf8",
  });
  return JSON.parse(out);
}

function sqlEscape(value) {
  return value.replace(/'/g, "''");
}

loadEnvLocal();

const email = process.argv[2] ?? "zero305747648@gmail.com";
const safeEmail = sqlEscape(email);

const { rows } = dbQuery(
  `SELECT id, email, is_complete FROM profiles WHERE email = '${safeEmail}' LIMIT 1`,
);

if (!rows?.length) {
  console.error(`No profile found for ${email}`);
  process.exit(1);
}

const user = rows[0];
const wasComplete = Boolean(user.is_complete);
const userId = user.id;

const workExperience = sqlEscape(
  JSON.stringify([
    {
      company: "Acme Corp",
      title: "Frontend Engineer",
      startDate: "2022-01",
      endDate: "",
      current: true,
      responsibilities:
        "Built product UI with React and Next.js. Improved Core Web Vitals.",
    },
  ]),
);

const education = sqlEscape(
  JSON.stringify({
    degree: "bachelor",
    field_of_study: "Computer Science",
    institution: "State University",
    graduation_year: "2020",
  }),
);

dbQuery(
  `UPDATE profiles SET full_name = 'Test User', phone = '+1 555 123 4567', location = 'San Francisco, USA', current_title = 'Frontend Engineer', experience_level = 'mid', years_experience = 4, skills = ARRAY['React','TypeScript','Next.js']::text[], industries = ARRAY['Technology']::text[], work_experience = '${workExperience}'::jsonb, education = '${education}'::jsonb, job_titles_seeking = ARRAY['Frontend Engineer','React Developer']::text[], remote_preference = 'hybrid', preferred_locations = ARRAY['San Francisco','Remote']::text[], salary_expectation = '120000 USD', cover_letter_tone = 'formal', linkedin_url = 'https://linkedin.com/in/testuser', portfolio_url = 'https://github.com/testuser', work_authorization = 'citizen', is_complete = true, updated_at = now() WHERE id = '${userId}'`,
);

const { rows: updated } = dbQuery(
  `SELECT id, email, is_complete, full_name, phone, location FROM profiles WHERE id = '${userId}'`,
);

let posthogSent = false;

if (!wasComplete) {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (key && host) {
    const posthog = new PostHog(key, { host, flushAt: 1, flushInterval: 0 });
    posthog.capture({
      distinctId: userId,
      event: "profile_completed",
      properties: { userId },
    });
    await posthog.shutdown();
    posthogSent = true;
  }
}

console.log(
  JSON.stringify(
    { ok: true, userId, wasComplete, posthogSent, profile: updated[0] },
    null,
    2,
  ),
);
