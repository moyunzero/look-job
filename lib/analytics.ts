import { createInsforgeServer } from "@/lib/insforge-server";
import { MATCH_THRESHOLD } from "@/lib/utils";

export type TimeSeriesPoint = {
  day: string;
  value: number;
  isoKey: string;
};

export type ScoreBucket = {
  range: string;
  value: number;
  scoreMin: number;
  scoreMax: number;
};

const MS_PER_DAY = 1000 * 60 * 60 * 24;

type FoundAtRow = { found_at: string | null };
type ResearchedAtRow = { researched_at: string | null };
type TailoredAtRow = { tailored_resume_at: string | null };
type MatchScoreRow = { match_score: number | null };

function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDayLabel(isoKey: string): string {
  return isoKey.slice(5);
}

function buildTimeSeriesFromCounts(
  counts: Map<string, number>,
  days: number,
): TimeSeriesPoint[] {
  const result: TimeSeriesPoint[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today.getTime() - i * MS_PER_DAY);
    const key = getDateKey(d);
    result.push({
      day: formatDayLabel(key),
      value: counts.get(key) || 0,
      isoKey: key,
    });
  }
  return result;
}

function countRowsByDateField(
  rows: Array<Record<string, string | null>>,
  field: string,
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = row[field];
    if (!value) continue;
    const key = getDateKey(new Date(value));
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return counts;
}

export async function getJobsFoundOverTime(
  userId: string,
  days = 30,
): Promise<TimeSeriesPoint[]> {
  const insforge = await createInsforgeServer();
  const after = new Date(Date.now() - (days + 1) * MS_PER_DAY).toISOString();

  const { data } = await insforge.database
    .from("jobs")
    .select("found_at")
    .eq("user_id", userId)
    .gte("found_at", after);

  return buildTimeSeriesFromCounts(
    countRowsByDateField((data ?? []) as FoundAtRow[], "found_at"),
    days,
  );
}

export async function getCompanyResearchActivity(
  userId: string,
  days = 7,
): Promise<TimeSeriesPoint[]> {
  const insforge = await createInsforgeServer();
  const after = new Date(Date.now() - (days + 1) * MS_PER_DAY).toISOString();

  const { data } = await insforge.database
    .from("jobs")
    .select("researched_at")
    .eq("user_id", userId)
    .not("company_research", "is", null)
    .not("researched_at", "is", null)
    .gte("researched_at", after);

  return buildTimeSeriesFromCounts(
    countRowsByDateField((data ?? []) as ResearchedAtRow[], "researched_at"),
    days,
  );
}

export async function getResumeTailoringActivity(
  userId: string,
  days = 7,
): Promise<TimeSeriesPoint[]> {
  const insforge = await createInsforgeServer();
  const after = new Date(Date.now() - (days + 1) * MS_PER_DAY).toISOString();

  const { data } = await insforge.database
    .from("jobs")
    .select("tailored_resume_at")
    .eq("user_id", userId)
    .not("tailored_resume_at", "is", null)
    .gte("tailored_resume_at", after);

  return buildTimeSeriesFromCounts(
    countRowsByDateField((data ?? []) as TailoredAtRow[], "tailored_resume_at"),
    days,
  );
}

export async function getMatchScoreDistribution(
  userId: string,
): Promise<ScoreBucket[]> {
  const insforge = await createInsforgeServer();

  const { data } = await insforge.database
    .from("jobs")
    .select("match_score")
    .eq("user_id", userId)
    .not("match_score", "is", null);

  const buckets: Record<string, number> = {
    "50-60": 0,
    "60-70": 0,
    "70-80": 0,
    "80-90": 0,
    "90-100": 0,
  };

  for (const row of (data ?? []) as MatchScoreRow[]) {
    const score = row.match_score;
    if (typeof score !== "number") continue;
    if (score < 60) buckets["50-60"]! += 1;
    else if (score < MATCH_THRESHOLD) buckets["60-70"]! += 1;
    else if (score < 80) buckets["70-80"]! += 1;
    else if (score < 90) buckets["80-90"]! += 1;
    else buckets["90-100"]! += 1;
  }

  return [
    { range: "50-60", value: buckets["50-60"]!, scoreMin: 50, scoreMax: 59 },
    { range: "60-70", value: buckets["60-70"]!, scoreMin: 60, scoreMax: 69 },
    {
      range: "70-80",
      value: buckets["70-80"]!,
      scoreMin: MATCH_THRESHOLD,
      scoreMax: 79,
    },
    { range: "80-90", value: buckets["80-90"]!, scoreMin: 80, scoreMax: 89 },
    { range: "90-100", value: buckets["90-100"]!, scoreMin: 90, scoreMax: 100 },
  ];
}
