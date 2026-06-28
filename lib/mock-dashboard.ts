export type StatCardData = {
  label: string;
  value: string;
  trend: string;
  trendPositive?: boolean;
};

export const mockStats: StatCardData[] = [
  { label: "Total Jobs Found", value: "47", trend: "+12", trendPositive: true },
  { label: "Avg. Match Rate", value: "78%", trend: "+5%", trendPositive: true },
  { label: "Companies Researched", value: "9", trend: "+2", trendPositive: true },
  { label: "Jobs This Week", value: "14", trend: "+3", trendPositive: true },
];

export type ActivityItem = {
  id: number;
  type: "search" | "research";
  message: string;
  at: string;
};

export const mockActivity: ActivityItem[] = [
  { id: 1, type: "search", message: "Found 12 jobs for Frontend Engineer", at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() },
  { id: 2, type: "research", message: "Researched Stripe", at: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString() },
  { id: 3, type: "search", message: "Found 8 jobs for React Developer", at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 4, type: "research", message: "Researched Vercel", at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() },
  { id: 5, type: "search", message: "Found 5 jobs for Full Stack Engineer", at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() },
];

export const mockTailoringActivity = [
  { day: "06-22", value: 1, isoKey: "2026-06-22" },
  { day: "06-23", value: 0, isoKey: "2026-06-23" },
  { day: "06-24", value: 2, isoKey: "2026-06-24" },
  { day: "06-25", value: 1, isoKey: "2026-06-25" },
  { day: "06-26", value: 3, isoKey: "2026-06-26" },
  { day: "06-27", value: 1, isoKey: "2026-06-27" },
  { day: "06-28", value: 1, isoKey: "2026-06-28" },
];

export const mockResearchActivity = [
  { day: "06-22", value: 0, isoKey: "2026-06-22" },
  { day: "06-23", value: 1, isoKey: "2026-06-23" },
  { day: "06-24", value: 0, isoKey: "2026-06-24" },
  { day: "06-25", value: 2, isoKey: "2026-06-25" },
  { day: "06-26", value: 1, isoKey: "2026-06-26" },
  { day: "06-27", value: 0, isoKey: "2026-06-27" },
  { day: "06-28", value: 1, isoKey: "2026-06-28" },
];

export const mockJobsOverTime = [
  { day: "06-01", value: 3, isoKey: "2026-06-01" },
  { day: "06-08", value: 5, isoKey: "2026-06-08" },
  { day: "06-15", value: 2, isoKey: "2026-06-15" },
  { day: "06-22", value: 8, isoKey: "2026-06-22" },
  { day: "06-28", value: 6, isoKey: "2026-06-28" },
];

export const mockScoreDistribution = [
  { range: "50-60", value: 2, scoreMin: 50, scoreMax: 59 },
  { range: "60-70", value: 5, scoreMin: 60, scoreMax: 69 },
  { range: "70-80", value: 12, scoreMin: 70, scoreMax: 79 },
  { range: "80-90", value: 18, scoreMin: 80, scoreMax: 89 },
  { range: "90-100", value: 10, scoreMin: 90, scoreMax: 100 },
];
