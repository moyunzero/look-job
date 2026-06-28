import type { ExternalJob } from "@/types";

type RemoteOkRaw = {
  id?: string | number;
  company?: string;
  position?: string;
  description?: string;
  location?: string;
  date?: string;
  apply_url?: string;
  url?: string;
  salary_min?: number | null;
  salary_max?: number | null;
  tags?: string[];
};

/** RemoteOK returns a legal notice object as first item. */
function isJob(j: unknown): j is RemoteOkRaw {
  return !!j && typeof j === "object" && "id" in j && "position" in j;
}

function cleanDescription(html?: string): string {
  if (!html) return "";
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1800);
}

function formatRemoteOkSalary(job: RemoteOkRaw): string | null {
  if (!job.salary_min) return null;
  const min = Math.round(job.salary_min / 1000);
  const max = job.salary_max ? Math.round(job.salary_max / 1000) : min;
  return `$${min}k – $${max}k`;
}

/**
 * Fetches recent remote-friendly jobs from RemoteOK public API (no key).
 * Filters client-side by title/company keywords for relevance.
 * Returns normalized ExternalJob with provider "remoteok".
 */
export async function fetchJobsFromRemoteOk(
  jobTitle: string,
  location: string,
): Promise<ExternalJob[]> {
  const res = await fetch("https://remoteok.com/api", {
    headers: { "User-Agent": "LookJob (+https://github.com)" },
  });

  if (!res.ok) {
    throw new Error(`RemoteOK API error: ${res.status}`);
  }

  const raw = (await res.json()) as unknown[];
  const jobs = raw.filter(isJob);

  const titleQ = jobTitle.toLowerCase().trim();
  const locQ = location.toLowerCase().trim();

  const hasRemoteIntent = (q: string) =>
    !q || /\b(remote|anywhere|world|global|distributed|wfh|home)\b/.test(q);

  const filtered = jobs.filter((j) => {
    const pos = (j.position ?? "").toLowerCase();
    const comp = (j.company ?? "").toLowerCase();
    const tags = (j.tags ?? []).join(" ").toLowerCase();
    const hay = `${pos} ${comp} ${tags}`;

    // Title match: at least one meaningful word from query
    if (titleQ) {
      const words = titleQ.split(/\s+/).filter((w) => w.length >= 2);
      if (words.length > 0) {
        const hasWordMatch = words.some((w) => hay.includes(w));
        if (!hasWordMatch) return false;
      }
    }

    // Location handling
    if (locQ) {
      const jloc = (j.location ?? "").toLowerCase();
      if (hasRemoteIntent(location)) {
        // RemoteOK is remote-first. Reject only if it looks explicitly office-only.
        const looksOfficeOnly =
          /office|onsite/.test(jloc) && !/remote/.test(jloc);
        if (looksOfficeOnly) return false;
      } else if (!jloc.includes(locQ)) {
        return false;
      }
    }

    return true;
  });

  return filtered.slice(0, 50).map((j): ExternalJob => ({
    provider: "remoteok",
    externalId: j.id != null ? String(j.id) : null,
    title: j.position ?? "",
    company: j.company ?? "",
    location: j.location ?? "Remote",
    description: cleanDescription(j.description),
    url: j.apply_url || j.url || "",
    salary: formatRemoteOkSalary(j),
    jobType: "fulltime",
    postedAt: j.date ?? null,
  }));
}
