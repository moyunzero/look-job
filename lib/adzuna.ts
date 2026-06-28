import type { ExternalJob } from "@/types";

const SUPPORTED_COUNTRIES = new Set(["us", "gb", "ca", "au"]);

/** Shape returned by Adzuna search API (internal to this provider adapter). */
type AdzunaJob = {
  id: string;
  title: string;
  company: { display_name: string };
  location: { display_name: string };
  description: string;
  redirect_url: string;
  salary_min?: number;
  salary_max?: number;
  salary_is_predicted?: string;
  contract_type?: string;
  created: string;
};

/** Infer Adzuna country code from location text; defaults to `us`. */
export function detectAdzunaCountry(location: string): string {
  const value = location.toLowerCase();

  if (
    /\b(uk|united kingdom|london|england|scotland|wales|manchester|birmingham)\b/.test(
      value,
    )
  ) {
    return "gb";
  }

  if (
    /\b(canada|toronto|vancouver|montreal|calgary|ottawa)\b/.test(value)
  ) {
    return "ca";
  }

  if (
    /\b(australia|sydney|melbourne|brisbane|perth|adelaide)\b/.test(value)
  ) {
    return "au";
  }

  return "us";
}

export function formatAdzunaSalary(job: AdzunaJob): string | null {
  if (!job.salary_min) {
    return null;
  }

  const min = Math.round(job.salary_min / 1000);
  const max = job.salary_max
    ? Math.round(job.salary_max / 1000)
    : min;

  return `$${min}k – $${max}k`;
}

export function normalizeJobType(contractType?: string): string {
  if (!contractType) {
    return "fulltime";
  }

  const value = contractType.toLowerCase();
  if (value.includes("part")) {
    return "parttime";
  }
  if (value.includes("contract")) {
    return "contract";
  }

  return "fulltime";
}

/** Max jobs we will ever pull + score in a single search (to protect LLM tokens/time). */
export const MAX_SEARCH_RESULTS = 100;

/** Adzuna recommended max per page (higher values often capped or slower). */
export const ADZUNA_PER_PAGE = 50;

type AdzunaSearchResponse = {
  results?: AdzunaJob[];
  count?: number;
};

export async function searchAdzunaJobs(
  jobTitle: string,
  location: string,
  maxResults: number = MAX_SEARCH_RESULTS,
): Promise<AdzunaJob[]> {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;

  if (!appId || !appKey) {
    throw new Error("Adzuna API is not configured.");
  }

  const country = detectAdzunaCountry(location);
  if (!SUPPORTED_COUNTRIES.has(country)) {
    throw new Error(`Unsupported Adzuna country: ${country}`);
  }

  const target = Math.min(Math.max(1, Math.floor(maxResults)), MAX_SEARCH_RESULTS);
  const perPage = ADZUNA_PER_PAGE;
  const maxPages = Math.ceil(target / perPage);

  const trimmedLocation = location.trim();
  const remoteIntent = /\b(remote|anywhere|world|global|distributed|wfh)\b/i.test(
    trimmedLocation,
  );
  const collected: AdzunaJob[] = [];

  for (let page = 1; page <= maxPages; page += 1) {
    const params = new URLSearchParams({
      app_id: appId,
      app_key: appKey,
      what: jobTitle,
      category: "it-jobs",
      results_per_page: String(perPage),
      "content-type": "application/json",
    });

    // When user wants remote, omit 'where' (or let Adzuna return broader results).
    // Specific cities/countries still use 'where'.
    if (trimmedLocation && !remoteIntent) {
      params.set("where", trimmedLocation);
    }

    const response = await fetch(
      `https://api.adzuna.com/v1/api/jobs/${country}/search/${page}?${params}`,
    );

    if (!response.ok) {
      throw new Error(`Adzuna API error: ${response.status}`);
    }

    const data = (await response.json()) as AdzunaSearchResponse;
    const pageResults = data.results ?? [];

    collected.push(...pageResults);

    // Early exit conditions
    if (collected.length >= target) {
      break;
    }
    if (typeof data.count === "number" && data.count > 0 && collected.length >= data.count) {
      break;
    }
  }

  return collected.slice(0, target);
}

/** Map one Adzuna result into the common ExternalJob shape. */
function mapAdzunaToExternalJob(job: AdzunaJob): ExternalJob {
  return {
    provider: "adzuna",
    externalId: job.id ?? null,
    title: job.title,
    company: job.company?.display_name ?? "",
    location: job.location?.display_name ?? "",
    description: job.description ?? "",
    url: job.redirect_url,
    salary: formatAdzunaSalary(job),
    jobType: normalizeJobType(job.contract_type),
    postedAt: job.created ?? null,
  };
}

/**
 * High-level entry for the discovery layer.
 * Returns normalized ExternalJob[] ready for scoring / dedupe / persist.
 * Provider-agnostic callers should use this (or equivalent from other providers).
 */
export async function fetchJobsFromAdzuna(
  jobTitle: string,
  location: string,
  maxResults: number = MAX_SEARCH_RESULTS,
): Promise<ExternalJob[]> {
  const raw = await searchAdzunaJobs(jobTitle, location, maxResults);
  return raw.map(mapAdzunaToExternalJob);
}
