import { JOBS_LIST_PAGE_SIZE, jobRowToListItem } from "@/lib/jobs";
import { createInsforgeServer } from "@/lib/insforge-server";
import { MATCH_THRESHOLD } from "@/lib/utils";
import type { JobListItem, JobRow } from "@/types";

type MatchScoreRow = { match_score: number | null };
type AgentRunActivityRow = {
  id: string;
  job_title_searched: string | null;
  jobs_found: number | null;
  completed_at: string | null;
};
type ResearchedJobRow = {
  id: string;
  company: string;
  researched_at: string | null;
};
type AppliedJobRow = {
  id: string;
  company: string;
  applied_at: string | null;
};

export type JobsQueryOptions = {
  page?: number;
  matchFilter?: "all" | "high" | "low";
  sort?: "match" | "newest" | "oldest";
  query?: string;
};

export type JobsResult = {
  jobs: JobListItem[];
  total: number;
};

export async function getJobsForUser(
  userId: string,
  options: JobsQueryOptions = {},
): Promise<JobsResult> {
  const insforge = await createInsforgeServer();

  const page = Math.max(1, options.page ?? 1);
  const pageSize = JOBS_LIST_PAGE_SIZE;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = insforge.database
    .from("jobs")
    .select("*", { count: "exact" })
    .eq("user_id", userId);

  const q = options.query?.trim();
  if (q) {
    query = query.or(`company.ilike.%${q}%,title.ilike.%${q}%`);
  }

  if (options.matchFilter === "high") {
    query = query.gte("match_score", MATCH_THRESHOLD);
  } else if (options.matchFilter === "low") {
    query = query.lt("match_score", MATCH_THRESHOLD);
  }

  const sort = options.sort ?? "match";
  if (sort === "match") {
    query = query
      .order("match_score", { ascending: false })
      .order("found_at", { ascending: false });
  } else if (sort === "newest") {
    query = query.order("found_at", { ascending: false });
  } else {
    query = query.order("found_at", { ascending: true });
  }

  query = query.range(from, to);

  const { data, count, error } = await query;

  if (error) {
    console.error("[jobs-server/getJobsForUser]", error);
    return { jobs: [], total: 0 };
  }

  const jobs = ((data ?? []) as JobRow[]).map(jobRowToListItem);
  const total = count ?? 0;

  return { jobs, total };
}

export async function getJobForUser(
  userId: string,
  jobId: string,
): Promise<JobRow | null> {
  const insforge = await createInsforgeServer();
  const { data, error } = await insforge.database
    .from("jobs")
    .select("*")
    .eq("user_id", userId)
    .eq("id", jobId)
    .single();

  if (error) {
    if (error.code !== "PGRST116") {
      console.error("[jobs-server/getJobForUser]", error);
    }
    return null;
  }

  return (data as JobRow) ?? null;
}

export async function getDashboardStats(userId: string): Promise<{
  totalJobs: number;
  avgMatchRate: number;
  companiesResearched: number;
  jobsThisWeek: number;
  strongMatches: number;
  jobsPrevWeek: number;            // for trend
}> {
  const insforge = await createInsforgeServer();

  const now = Date.now();
  const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();
  const fourteenDaysAgo = new Date(now - 14 * 24 * 60 * 60 * 1000).toISOString();

  const { count: totalJobsCount } = await insforge.database
    .from("jobs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId);

  const { data: matchRows } = await insforge.database
    .from("jobs")
    .select("match_score")
    .eq("user_id", userId)
    .not("match_score", "is", null);

  const scores = ((matchRows ?? []) as MatchScoreRow[])
    .map((row) => row.match_score)
    .filter((score): score is number => typeof score === "number");
  const avgMatchRate =
    scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

  const strongMatches = scores.filter((score) => score >= MATCH_THRESHOLD).length;

  const { count: researchedCount } = await insforge.database
    .from("jobs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .not("company_research", "is", null);

  const { count: weekCount } = await insforge.database
    .from("jobs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("found_at", sevenDaysAgo);

  const { count: prevWeekCount } = await insforge.database
    .from("jobs")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("found_at", fourteenDaysAgo)
    .lt("found_at", sevenDaysAgo);

  return {
    totalJobs: totalJobsCount ?? 0,
    avgMatchRate,
    companiesResearched: researchedCount ?? 0,
    jobsThisWeek: weekCount ?? 0,
    strongMatches,
    jobsPrevWeek: prevWeekCount ?? 0,
  };
}

export type DashboardActivity = {
  id: string;
  type: "search" | "research" | "applied";
  message: string;
  at: string;
  href?: string;
};

export async function getRecentActivity(userId: string, limit = 6): Promise<DashboardActivity[]> {
  const insforge = await createInsforgeServer();

  const activities: DashboardActivity[] = [];

  const { data: runs } = await insforge.database
    .from("agent_runs")
    .select("id, job_title_searched, jobs_found, completed_at")
    .eq("user_id", userId)
    .not("completed_at", "is", null)
    .order("completed_at", { ascending: false })
    .limit(limit);

  ((runs ?? []) as AgentRunActivityRow[]).forEach((run) => {
    const jobsFound = run.jobs_found ?? 0;
    if (!run.completed_at || jobsFound === 0) {
      return;
    }

    activities.push({
      id: `run-${run.id}`,
      type: "search",
      message: `Found ${jobsFound} job${jobsFound === 1 ? "" : "s"} for ${run.job_title_searched ?? "roles"}`,
      at: run.completed_at,
    });
  });

  const { data: researched } = await insforge.database
    .from("jobs")
    .select("id, company, researched_at")
    .eq("user_id", userId)
    .not("company_research", "is", null)
    .not("researched_at", "is", null)
    .order("researched_at", { ascending: false })
    .limit(limit);

  ((researched ?? []) as ResearchedJobRow[]).forEach((j) => {
    if (j.researched_at) {
      activities.push({
        id: `research-${j.id}`,
        type: "research",
        message: `Researched ${j.company}`,
        at: j.researched_at,
        href: `/find-jobs/${j.id}`,
      });
    }
  });

  const { data: applied } = await insforge.database
    .from("jobs")
    .select("id, company, applied_at")
    .eq("user_id", userId)
    .not("applied_at", "is", null)
    .order("applied_at", { ascending: false })
    .limit(limit);

  ((applied ?? []) as AppliedJobRow[]).forEach((j) => {
    if (j.applied_at) {
      activities.push({
        id: `applied-${j.id}`,
        type: "applied",
        message: `Applied to ${j.company}`,
        at: j.applied_at,
        href: `/find-jobs/${j.id}`,
      });
    }
  });

  activities.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  return activities.slice(0, limit);
}
