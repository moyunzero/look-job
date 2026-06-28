import Browserbase from "@browserbasehq/sdk";

export function createBrowserbaseClient() {
  const apiKey = process.env.BROWSERBASE_API_KEY;
  if (!apiKey) {
    throw new Error("BROWSERBASE_API_KEY is not configured.");
  }
  return new Browserbase({ apiKey });
}

export async function createResearchSession() {
  const projectId = process.env.BROWSERBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error("BROWSERBASE_PROJECT_ID is not configured.");
  }

  const bb = createBrowserbaseClient();
  // Single session, ~2 min timeout sufficient for homepage + up to 3 sub-pages
  return bb.sessions.create({
    projectId,
    timeout: 120,
  });
}
