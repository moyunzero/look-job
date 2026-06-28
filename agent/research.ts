import { Stagehand } from "@browserbasehq/stagehand";
import { generateObject } from "ai";
import { getJobForUser } from "@/lib/jobs-server";
import { getProfileForUser } from "@/lib/profile-server";
import { logAgentMessage } from "@/lib/agent-logs";
import { createPostHogServer } from "@/lib/posthog-server";
import {
  createLanguageModel,
  resolveLlmConfig,
} from "@/lib/llm";
import { createResearchSession } from "@/lib/browserbase";
import {
  companyResearchSchema,
  homepageExtractSchema,
  subpageExtractSchema,
  type CompanyResearch,
  type HomepageExtract,
  type SubpageExtract,
} from "@/lib/schemas/company-research";

const MAX_SUB_PAGES = 3;

type BrowserSubPage = {
  url: string;
  keyPoints: string[];
  technologies: string[];
  valuesOrCulture: string[];
  notable: string[];
};

type BrowserResearchPayload = {
  oneLiner: string;
  productSummary: string;
  signals: string[];
  subPages: BrowserSubPage[];
  notable: string[];
  techMentions: string[];
  cultureSignals: string[];
};

type StagehandNavPage = {
  goto: (url: string, options?: { waitUntil?: string }) => Promise<unknown>;
};

function pickBestLinks(links: Array<{ url: string; kind: string }>): string[] {
  const priority = ["about", "blog", "engineering", "product", "team", "careers", "other"];
  const sorted = [...links].sort((a, b) => {
    const pa = priority.indexOf(a.kind);
    const pb = priority.indexOf(b.kind);
    return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb);
  });
  return sorted.slice(0, MAX_SUB_PAGES).map((link) => link.url);
}

async function deriveCompanyHomepage(
  redirectUrl: string | null | undefined,
  companyName: string,
): Promise<string> {
  if (redirectUrl) {
    try {
      const res = await fetch(redirectUrl, { redirect: "follow" });
      const finalUrl = res.url;
      if (finalUrl && !finalUrl.includes("adzuna.com")) {
        try {
          const u = new URL(finalUrl);
          const hostParts = u.hostname.split(".");
          const root =
            hostParts.length >= 2
              ? hostParts.slice(-2).join(".")
              : u.hostname;
          return `https://${root}`;
        } catch {
          // fall through
        }
      }
    } catch {
      // ignore, fall back
    }
  }

  const clean = companyName
    .replace(/\s*(Inc\.?|LLC|Ltd\.?|Corp\.?|Co\.?|Inc|Ltd|Corp)?\s*$/i, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
  return `https://www.${clean}.com`;
}

function getStagehandPage(stagehand: Stagehand): StagehandNavPage {
  const active = stagehand.context.activePage?.();
  if (active) {
    return active as unknown as StagehandNavPage;
  }

  const legacy = (stagehand as { page?: StagehandNavPage }).page;
  if (legacy) {
    return legacy;
  }

  throw new Error("No active Stagehand page");
}

function buildCompanyResearchFromExtracts(
  homepage: HomepageExtract | null,
  subPages: Array<{ url: string; data: SubpageExtract }>,
): BrowserResearchPayload {
  const signals = homepage?.signals ?? [];
  const techFromSubs = subPages.flatMap((page) => page.data.technologies ?? []);
  const cultureFromSubs = subPages.flatMap(
    (page) => page.data.valuesOrCulture ?? [],
  );
  const notable = subPages.flatMap((page) => page.data.notable ?? []);

  return {
    oneLiner: homepage?.oneLiner ?? "",
    productSummary: homepage?.productSummary ?? "",
    signals,
    subPages: subPages.map((page) => ({
      url: page.url,
      keyPoints: page.data.keyPoints ?? [],
      technologies: page.data.technologies ?? [],
      valuesOrCulture: page.data.valuesOrCulture ?? [],
      notable: page.data.notable ?? [],
    })),
    notable,
    techMentions: Array.from(new Set(techFromSubs)),
    cultureSignals: Array.from(new Set(cultureFromSubs)),
  };
}

async function extractHomepage(
  stagehand: Stagehand,
  url: string,
): Promise<HomepageExtract> {
  const page = getStagehandPage(stagehand);
  try {
    await page.goto(url, { waitUntil: "networkidle" });
  } catch {
    // continue with whatever loaded
  }
  const instruction =
    "This is a company's homepage. Capture what the company actually does, who it's for, and any concrete signals (funding, customers, scale, mission, recent launches). Then find the internal links most worth visiting to research them as an employer.";
  const raw: unknown = await stagehand.extract(
    instruction,
    homepageExtractSchema,
  );
  return homepageExtractSchema.parse(raw);
}

async function extractSubpage(
  stagehand: Stagehand,
  url: string,
): Promise<SubpageExtract> {
  const page = getStagehandPage(stagehand);
  try {
    await page.goto(url, { waitUntil: "networkidle" });
  } catch {
    // continue with whatever loaded
  }
  const instruction =
    "Extract substance that helps a candidate understand this company before applying: what they do, their values and how they work, the specific technologies and tools they use, notable projects or customers, and how the team operates. Ignore nav, footers, cookie banners, and generic marketing copy.";
  const raw: unknown = await stagehand.extract(
    instruction,
    subpageExtractSchema,
  );
  return subpageExtractSchema.parse(raw);
}

export async function researchCompanyForJob(
  jobId: string,
  userId: string,
): Promise<{ success: boolean; research?: CompanyResearch; error?: string }> {
  const posthog = createPostHogServer();

  const job = await getJobForUser(userId, jobId);
  if (!job) {
    return { success: false, error: "Job not found." };
  }

  const { form: profile } = await getProfileForUser(userId, "");

  let browserResearch: BrowserResearchPayload = {
    oneLiner: "",
    productSummary: "",
    signals: [],
    subPages: [],
    notable: [],
    techMentions: [],
    cultureSignals: [],
  };
  let stagehand: Stagehand | null = null;

  try {
    const homepageUrl = await deriveCompanyHomepage(
      job.source_url || job.external_apply_url,
      job.company,
    );

    await logAgentMessage(
      userId,
      job.run_id ?? "",
      `Starting company research for ${job.company} at ${homepageUrl}`,
      "info",
      jobId,
    );

    const session = await createResearchSession();
    stagehand = new Stagehand({
      env: "BROWSERBASE",
      apiKey: process.env.BROWSERBASE_API_KEY!,
      projectId: process.env.BROWSERBASE_PROJECT_ID!,
      browserbaseSessionID: session.id,
      model: {
        modelName: process.env.LLM_MODEL!,
        apiKey: process.env.LLM_API_KEY!,
      },
      disablePino: true,
    });

    await stagehand.init();

    let homepageData: HomepageExtract | null = null;
    try {
      homepageData = await extractHomepage(stagehand, homepageUrl);
    } catch (error) {
      await logAgentMessage(
        userId,
        job.run_id ?? "",
        `Homepage extraction failed for ${job.company}: ${error instanceof Error ? error.message : "unknown"}`,
        "warning",
        jobId,
      );
    }

    const hasMeaningfulHomepage =
      homepageData &&
      (homepageData.oneLiner || homepageData.productSummary);

    const collectedSub: Array<{ url: string; data: SubpageExtract }> = [];

    if (
      hasMeaningfulHomepage &&
      homepageData &&
      Array.isArray(homepageData.pageLinks)
    ) {
      const best = pickBestLinks(homepageData.pageLinks);
      for (const linkUrl of best) {
        try {
          const sub = await extractSubpage(stagehand, linkUrl);
          collectedSub.push({ url: linkUrl, data: sub });
        } catch (error) {
          await logAgentMessage(
            userId,
            job.run_id ?? "",
            `Subpage extraction failed for ${linkUrl}: ${error instanceof Error ? error.message : "unknown"}`,
            "warning",
            jobId,
          );
        }
      }
    }

    browserResearch = buildCompanyResearchFromExtracts(
      hasMeaningfulHomepage ? homepageData : null,
      collectedSub,
    );

    if (stagehand) {
      await stagehand.close().catch(() => {});
      stagehand = null;
    }
  } catch (error) {
    await logAgentMessage(
      userId,
      job.run_id ?? "",
      `Browser research failed for ${job.company}: ${error instanceof Error ? error.message : "unknown"}. Proceeding with synthesis from job + profile.`,
      "warning",
      jobId,
    );
  } finally {
    if (stagehand) {
      await stagehand.close().catch(() => {});
    }
  }

  const llmConfig = await resolveLlmConfig(userId);
  if (!llmConfig) {
    return { success: false, error: "LLM is not configured." };
  }

  const systemPrompt = `You are a sharp career strategist preparing a candidate to apply for a specific role. You are given (a) research collected from the company's own website, (b) the job posting, and (c) the candidate's profile. Produce a concise, concrete briefing that gives this specific candidate an edge for this specific role.

Rules:
- Ground every company claim in the provided research or job posting. Never invent funding, customers, headcount, or facts. If research was thin, infer carefully from the job posting and say what's inferred.
- Be specific to THIS candidate. Connect their actual skills and past work to this company's stack, product, and values. No generic advice that would apply to anyone.
- Turn the candidate's missing skills into a strategy: how to frame the gap honestly and what adjacent experience to lean on.
- Talking points and questions must reference real things from the research, the kind of detail that signals the candidate did their homework.
- Keep every item tight: one or two sentences. No fluff.

Return ONLY valid JSON matching this shape:
{
  "companyOverview": string,
  "techStack": string[],
  "culture": string[],
  "whyThisRole": string,
  "yourEdge": string[],
  "gapsToAddress": string[],
  "smartQuestions": string[],
  "interviewPrep": string[],
  "sources": string[]
}`;

  const userPrompt = `COMPANY RESEARCH (from their website):
${JSON.stringify(browserResearch)}

JOB POSTING:
Title: ${job.title}
Company: ${job.company}
Description: ${job.about_role ?? ""}
Matched skills (already computed): ${(job.matched_skills ?? []).join(", ")}
Missing skills (already computed): ${(job.missing_skills ?? []).join(", ")}

CANDIDATE PROFILE:
Current title: ${profile.currentTitle}
Experience: ${profile.yearsExperience} years, level ${profile.experienceLevel}
Skills: ${(profile.skills ?? []).join(", ")}
Work history: ${JSON.stringify(profile.workExperience ?? [])}`;

  let dossier: CompanyResearch;

  try {
    const { object } = await generateObject({
      model: createLanguageModel(llmConfig),
      schema: companyResearchSchema,
      temperature: 0.4,
      system: systemPrompt,
      prompt: userPrompt,
    });
    dossier = object;
  } catch {
    await logAgentMessage(
      userId,
      job.run_id ?? "",
      `LLM synthesis failed for ${job.company} research, using minimal fallback.`,
      "warning",
      jobId,
    );
    dossier = {
      companyOverview:
        job.about_role?.slice(0, 280) ||
        `The company is ${job.company}.`,
      techStack: job.matched_skills?.slice(0, 6) ?? [],
      culture: [],
      whyThisRole: "Role details from the original posting.",
      yourEdge: (profile.skills ?? []).slice(0, 3),
      gapsToAddress: job.missing_skills ?? [],
      smartQuestions: [],
      interviewPrep: [],
      sources: [],
    };
  }

  if (!dossier.sources.length && browserResearch.subPages.length > 0) {
    dossier.sources = browserResearch.subPages
      .map((page) => page.url)
      .slice(0, 4);
  }

  const { createInsforgeServer } = await import("@/lib/insforge-server");
  const insforge = await createInsforgeServer();
  await insforge.database
    .from("jobs")
    .update({ company_research: dossier, researched_at: new Date().toISOString() })
    .eq("id", jobId)
    .eq("user_id", userId);

  await logAgentMessage(
    userId,
    job.run_id ?? "",
    `Company research saved for ${job.company}.`,
    "success",
    jobId,
  );

  posthog?.capture({
    distinctId: userId,
    event: "company_researched",
    properties: { userId, jobId, company: job.company },
  });
  await posthog?.shutdown();

  return { success: true, research: dossier };
}
