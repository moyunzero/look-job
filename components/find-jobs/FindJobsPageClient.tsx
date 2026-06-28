"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CompanyAvatar } from "@/components/find-jobs/CompanyAvatar";
import { JobSourceBadge } from "@/components/find-jobs/JobSourceBadge";
import { MatchScoreBar } from "@/components/find-jobs/MatchScoreBar";
import { RelativeTime } from "@/components/ui/RelativeTime";
import { getVisiblePageNumbers, JOBS_LIST_PAGE_SIZE } from "@/lib/jobs";
import type { JobListItem } from "@/types";

type FindJobsPageClientProps = {
  jobs: JobListItem[];
  total: number;
  defaultJobTitle?: string;
  defaultLocation?: string;
};

type MatchFilter = "all" | "high" | "low";
type SortOption = "match" | "newest" | "oldest";

type SearchResult = {
  totalFound: number;
  strongMatches: number;
};

function SearchIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className="shrink-0"
      aria-hidden
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3-3" strokeLinecap="round" />
    </svg>
  );
}

export function FindJobsPageClient({
  jobs,
  total,
  defaultJobTitle = "",
  defaultLocation = "",
}: FindJobsPageClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const [jobTitle, setJobTitle] = useState(defaultJobTitle);
  const [location, setLocation] = useState(defaultLocation);
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [jobUrl, setJobUrl] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [isAddingUrl, setIsAddingUrl] = useState(false);

  const filterQuery = sp.get("q") ?? "";
  const [localFilterQuery, setLocalFilterQuery] = useState(filterQuery);
  const [prevFilterQuery, setPrevFilterQuery] = useState(filterQuery);
  if (filterQuery !== prevFilterQuery) {
    setPrevFilterQuery(filterQuery);
    setLocalFilterQuery(filterQuery);
  }
  const matchFilter: MatchFilter = (sp.get("filter") as MatchFilter) || "all";
  const sort: SortOption = (sp.get("sort") as SortOption) || "match";
  const page = Math.max(1, parseInt(sp.get("page") || "1", 10));
  const pageJobs = jobs;
  const totalPages = Math.max(1, Math.ceil(total / JOBS_LIST_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * JOBS_LIST_PAGE_SIZE;
  const pageEnd = Math.min(pageStart + pageJobs.length, total);

  async function handleSearch(event: React.FormEvent) {
    event.preventDefault();
    setSearchError(null);
    setIsSearching(true);

    try {
      const response = await fetch("/api/agent/find", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobTitle, location }),
      });

      const data = (await response.json()) as {
        success?: boolean;
        totalFound?: number;
        strongMatches?: number;
        error?: string;
      };

      if (!response.ok || !data.success) {
        setSearchResult(null);
        setSearchError(data.error ?? "Job search failed. Please try again.");
        return;
      }

      setSearchResult({
        totalFound: data.totalFound ?? 0,
        strongMatches: data.strongMatches ?? 0,
      });

      // After new search, reset to page 1 while preserving other filters
      const params = new URLSearchParams(sp.toString());
      params.set("page", "1");
      router.replace(`${pathname}?${params.toString()}`);
      router.refresh();
    } catch {
      setSearchResult(null);
      setSearchError("Job search failed. Please try again.");
    } finally {
      setIsSearching(false);
    }
  }

  const updateUrlFilters = useCallback(
    (updates: Partial<Record<"q" | "filter" | "sort" | "page", string>>) => {
      const params = new URLSearchParams(sp.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === "" || value == null) {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });
      if ("q" in updates || "filter" in updates || "sort" in updates) {
        params.set("page", "1");
      }
      router.replace(`${pathname}?${params.toString()}`);
    },
    [pathname, router, sp],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (localFilterQuery !== filterQuery) {
        updateUrlFilters({ q: localFilterQuery });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [localFilterQuery, filterQuery, updateUrlFilters]);

  async function handleAddFromUrl(event: React.FormEvent) {
    event.preventDefault();
    setUrlError(null);
    setIsAddingUrl(true);

    try {
      const response = await fetch("/api/jobs/from-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: jobUrl }),
      });

      const data = (await response.json()) as {
        success?: boolean;
        jobId?: string;
        error?: string;
      };

      if (!response.ok || !data.success || !data.jobId) {
        setUrlError(data.error ?? "Could not add job from that URL.");
        return;
      }

      setJobUrl("");
      router.push(`/find-jobs/${data.jobId}`);
      router.refresh();
    } catch {
      setUrlError("Could not add job from that URL.");
    } finally {
      setIsAddingUrl(false);
    }
  }

  const pageNumbers = useMemo(
    () => getVisiblePageNumbers(safePage, totalPages),
    [safePage, totalPages],
  );

  const emptyMessage =
    total === 0
      ? "No jobs yet. Run a search above to discover matches."
      : "No jobs match your filters.";

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-4 lg:flex-row lg:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="job-title"
              className="text-xs font-medium uppercase tracking-wide text-text-secondary"
            >
              Job Title
            </label>
            <input
              id="job-title"
              type="text"
              value={jobTitle}
              onChange={(event) => setJobTitle(event.target.value)}
              placeholder={defaultJobTitle || "Frontend Engineer"}
              disabled={isSearching}
              className="mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none disabled:opacity-60"
            />
          </div>
          <div className="flex-1">
            <label
              htmlFor="job-location"
              className="text-xs font-medium uppercase tracking-wide text-text-secondary"
            >
              Location
            </label>
            <input
              id="job-location"
              type="text"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder={defaultLocation || "Remote, New York..."}
              disabled={isSearching}
              className="mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none disabled:opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60 lg:mb-0"
          >
            <SearchIcon />
            {isSearching ? "Searching..." : "Find Jobs"}
          </button>
        </form>

        {searchError && (
          <p className="mt-4 text-sm text-error">{searchError}</p>
        )}

        {searchResult && !searchError && (
          <p className="mt-4 rounded-md bg-success-lightest px-4 py-3 text-sm font-medium text-success-foreground">
            Found {searchResult.totalFound} job
            {searchResult.totalFound === 1 ? "" : "s"} and saved{" "}
            {searchResult.strongMatches} strong match
            {searchResult.strongMatches === 1 ? "" : "es"}.
          </p>
        )}

        <form
          onSubmit={handleAddFromUrl}
          className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="job-url"
              className="text-xs font-medium uppercase tracking-wide text-text-secondary"
            >
              Or paste a job posting URL
            </label>
            <input
              id="job-url"
              type="url"
              value={jobUrl}
              onChange={(event) => setJobUrl(event.target.value)}
              placeholder="https://company.com/careers/role"
              disabled={isAddingUrl}
              className="mt-1.5 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none disabled:opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={isAddingUrl || !jobUrl.trim()}
            className="inline-flex items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary disabled:opacity-60 sm:mb-0"
          >
            {isAddingUrl ? "Adding..." : "Add from URL"}
          </button>
        </form>

        {urlError && <p className="mt-2 text-sm text-error">{urlError}</p>}
      </div>

      <div className="rounded-2xl border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-4 border-b border-border p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-muted">
              <SearchIcon />
            </span>
            <input
              type="search"
              value={localFilterQuery}
              onChange={(event) => setLocalFilterQuery(event.target.value)}
              placeholder="Filter by company or role..."
              className="w-full rounded-md border border-border bg-surface py-2 pr-3 pl-9 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <select
              value={matchFilter}
              onChange={(event) =>
                updateUrlFilters({ filter: event.target.value as MatchFilter })
              }
              className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
              aria-label="Filter by match level"
            >
              <option value="all">All Matches</option>
              <option value="high">High Match</option>
              <option value="low">Low Match</option>
            </select>
            <select
              value={sort}
              onChange={(event) =>
                updateUrlFilters({ sort: event.target.value as SortOption })
              }
              className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-accent focus:ring-1 focus:ring-accent focus:outline-none"
              aria-label="Sort jobs"
            >
              <option value="match">Match Score</option>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-border">
                {[
                  "Company",
                  "Role",
                  "Match Score",
                  "Salary Est.",
                  "Source",
                  "Date Found",
                ].map((heading) => (
                  <th
                    key={heading}
                    className="px-6 py-3 text-xs font-medium tracking-wide text-text-secondary uppercase"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageJobs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-sm text-text-muted"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                pageJobs.map((job, index) => (
                  <tr
                    key={job.id}
                    onClick={() => router.push(`/find-jobs/${job.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        router.push(`/find-jobs/${job.id}`);
                      }
                    }}
                    tabIndex={0}
                    className="cursor-pointer border-b border-border last:border-b-0 hover:bg-surface-secondary"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3 text-sm font-medium text-text-primary">
                        <CompanyAvatar
                          company={job.company}
                          index={pageStart + index}
                        />
                        {job.company}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-text-primary">
                      {job.role}
                    </td>
                    <td className="px-6 py-4">
                      <MatchScoreBar score={job.matchScore} />
                    </td>
                    <td className="px-6 py-4 text-sm text-text-primary">
                      {job.salaryEst}
                    </td>
                    <td className="px-6 py-4">
                      <JobSourceBadge source={job.source} provider={job.provider} />
                    </td>
                    <td className="px-6 py-4 text-sm text-text-muted">
                      <RelativeTime iso={job.foundAt} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-4 border-t border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-text-secondary">
            {total === 0
              ? "Showing 0 results"
              : `Showing ${pageStart + 1} to ${pageEnd} of ${total} results`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => updateUrlFilters({ page: String(Math.max(1, safePage - 1)) })}
              className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-primary hover:bg-surface-secondary disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            {pageNumbers.map((n, index) =>
              n === "ellipsis" ? (
                <span
                  key={`ellipsis-${index}`}
                  className="px-1 text-sm text-text-muted"
                  aria-hidden
                >
                  …
                </span>
              ) : (
                <button
                  key={n}
                  type="button"
                  onClick={() => updateUrlFilters({ page: String(n) })}
                  className={
                    n === safePage
                      ? "rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground"
                      : "rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-primary hover:bg-surface-secondary"
                  }
                >
                  {n}
                </button>
              ),
            )}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => updateUrlFilters({ page: String(Math.min(totalPages, safePage + 1)) })}
              className="rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-primary hover:bg-surface-secondary disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>

        <p className="border-t border-border px-6 py-3 text-xs text-text-muted">
          Data from public job boards (Adzuna, RemoteOK &amp; more)
        </p>
      </div>
    </div>
  );
}
