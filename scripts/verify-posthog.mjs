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

loadEnvLocal();

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

if (!key || !host) {
  console.error("Missing NEXT_PUBLIC_POSTHOG_KEY or NEXT_PUBLIC_POSTHOG_HOST in .env.local");
  process.exit(1);
}

const posthog = new PostHog(key, { host, flushAt: 1, flushInterval: 0 });
const distinctId = `verify-${Date.now()}`;

posthog.capture({
  distinctId,
  event: "profile_completed",
  properties: { userId: distinctId, source: "verify-posthog-script" },
});

await posthog.shutdown();
console.log("PostHog OK — profile_completed sent to", host);
console.log("distinctId:", distinctId);
