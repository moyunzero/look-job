import type { JobListItem, JobRow } from "@/types";

export const JOBS_LIST_PAGE_SIZE = 20;

/** Stable key for cross-run job deduplication (title + company). */
export function jobDedupeKey(title: string, company: string): string {
  return `${title.toLowerCase().trim()}|${company.toLowerCase().trim()}`;
}

export function formatRelativeDate(iso: string): string {
  const then = new Date(iso).getTime();
  const diffMs = Date.now() - then;

  if (Number.isNaN(then)) {
    return "";
  }

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 1) {
    return "Just now";
  }
  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  if (days === 1) {
    return "Yesterday";
  }
  if (days < 7) {
    return `${days}d ago`;
  }

  const weeks = Math.floor(days / 7);
  return `${weeks}w ago`;
}

/** Collapse redundant ranges like "$170k – $170k" → "$170k". */
export function formatSalaryDisplay(salary: string | null | undefined): string {
  if (!salary?.trim()) {
    return "—";
  }

  const parts = salary.split(/\s*[–—-]\s*/);
  if (parts.length === 2 && parts[0].trim() === parts[1].trim()) {
    return parts[0].trim();
  }

  return salary.trim();
}

export function getVisiblePageNumbers(
  current: number,
  total: number,
): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const pages = new Set<number>([1, total]);
  for (let i = current - 1; i <= current + 1; i += 1) {
    if (i >= 1 && i <= total) {
      pages.add(i);
    }
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | "ellipsis")[] = [];

  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      result.push("ellipsis");
    }
    result.push(sorted[i]);
  }

  return result;
}

export function jobRowToListItem(row: JobRow): JobListItem {
  return {
    id: row.id,
    company: row.company,
    role: row.title,
    matchScore: row.match_score ?? 0,
    salaryEst: formatSalaryDisplay(row.salary),
    source: row.source,
    provider: row.provider ?? null,
    dateFound: "",
    foundAt: row.found_at,
  };
}
