import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppNavbar } from "@/components/layout/AppNavbar";
import { StatsBar } from "@/components/dashboard/StatsBar";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { AnalyticsCharts } from "@/components/dashboard/AnalyticsCharts";
import { getCurrentUser } from "@/lib/auth";
import { getProfileForUser } from "@/lib/profile-server";
import { calculateProfileCompletion } from "@/lib/profile";
import { getDashboardStats, getRecentActivity } from "@/lib/jobs-server";
import {
  getCompanyResearchActivity,
  getJobsFoundOverTime,
  getMatchScoreDistribution,
  getResumeTailoringActivity,
} from "@/lib/analytics";
import { MATCH_THRESHOLD } from "@/lib/utils";

function ActivitySkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-card animate-pulse">
      <div className="h-4 w-32 rounded bg-surface-secondary" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-4 w-full rounded bg-surface-secondary" />
        ))}
      </div>
    </div>
  );
}

function ChartsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className={`rounded-2xl border border-border bg-surface p-6 shadow-card animate-pulse ${i === 3 ? "lg:col-span-2" : ""}`}
        >
          <div className="mb-4 h-4 w-40 rounded bg-surface-secondary" />
          <div className="h-64 rounded bg-surface-secondary" />
        </div>
      ))}
    </div>
  );
}

async function ActivitySection({ userId }: { userId: string }) {
  const recent = await getRecentActivity(userId);

  return (
    <RecentActivity
      items={recent.map((r) => ({
        id: r.id,
        type: r.type,
        message: r.message,
        at: r.at,
        href: r.href,
      }))}
    />
  );
}

async function AnalyticsSection({ userId }: { userId: string }) {
  const [jobsOverTime, researchActivity, tailoringActivity, scoreDist] =
    await Promise.all([
      getJobsFoundOverTime(userId),
      getCompanyResearchActivity(userId),
      getResumeTailoringActivity(userId),
      getMatchScoreDistribution(userId),
    ]);

  return (
    <>
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-semibold text-text-primary">Analytics</div>
        <span className="text-xs text-text-muted">Based on your activity in this app</span>
      </div>
      <AnalyticsCharts
        jobsOverTime={jobsOverTime}
        researchActivity={researchActivity}
        tailoringActivity={tailoringActivity}
        scoreDist={scoreDist}
      />
    </>
  );
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { form } = await getProfileForUser(user.id, user.email ?? "");
  const completion = calculateProfileCompletion(form);
  const showIncompleteBanner = !completion.isComplete;
  const displayName =
    form.fullName.trim() ||
    (user.email ? user.email.split("@")[0] : "there");

  const statsRaw = await getDashboardStats(user.id);
  const isEmpty = statsRaw.totalJobs === 0;

  const weekDelta = statsRaw.jobsThisWeek - statsRaw.jobsPrevWeek;
  const weekTrend = weekDelta === 0 ? "" : `${weekDelta > 0 ? "+" : ""}${weekDelta}`;

  const stats = [
    { label: "Total Jobs Found", value: String(statsRaw.totalJobs), trend: "", trendPositive: true },
    { label: "Avg. Match Rate", value: `${statsRaw.avgMatchRate}%`, trend: "", trendPositive: true },
    { label: "Companies Researched", value: String(statsRaw.companiesResearched), trend: "", trendPositive: true },
    { label: "Jobs This Week", value: String(statsRaw.jobsThisWeek), trend: weekTrend, trendPositive: weekDelta >= 0 },
  ];

  return (
    <div className="min-h-full bg-background">
      <AppNavbar active="dashboard" />

      <main className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-8 lg:px-8">
        <div>
          <h1 className="text-base font-semibold text-text-primary">Dashboard</h1>
          <p className="mt-1 text-sm text-text-secondary">Welcome back, {displayName}.</p>
        </div>

        {showIncompleteBanner && (
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-card sm:flex sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-medium text-text-primary">Your profile is {completion.percent}% complete.</div>
              <div className="text-xs text-text-secondary">
                Missing: {completion.missingFields.join(", ")}. Complete it for better matches.
              </div>
            </div>
            <Link
              href="/profile"
              className="mt-3 inline-flex items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 sm:mt-0"
            >
              Complete profile
            </Link>
          </div>
        )}

        {isEmpty ? (
          <div className="rounded-2xl border border-border bg-surface p-8 shadow-card text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-accent-muted text-accent">
              🔎
            </div>
            <h2 className="text-lg font-semibold text-text-primary">Start discovering jobs</h2>
            <p className="mt-2 max-w-md mx-auto text-sm text-text-secondary">
              Your dashboard will show match rates, recent activity, and trends once you run your first search.
            </p>
            <Link
              href="/find-jobs"
              className="mt-5 inline-flex items-center justify-center rounded-md bg-accent px-6 py-2.5 text-sm font-medium text-accent-foreground hover:opacity-90"
            >
              Find your first jobs
            </Link>
            <div className="mt-3 text-xs text-text-muted">
              Takes less than a minute after your profile is complete.
            </div>
          </div>
        ) : (
          <>
            <StatsBar stats={stats} />

            {statsRaw.totalJobs > 0 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-secondary">
                <Link href="/find-jobs?filter=high" className="hover:text-accent">
                  View{" "}
                  <span className="font-medium text-text-primary">
                    {statsRaw.strongMatches}
                  </span>{" "}
                  strong matches (≥{MATCH_THRESHOLD}%)
                </Link>
                <span className="hidden sm:inline text-border">·</span>
                <span>Data updates automatically after you search or research companies.</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="lg:col-span-1">
                <Suspense fallback={<ActivitySkeleton />}>
                  <ActivitySection userId={user.id} />
                </Suspense>
              </div>

              <div className="lg:col-span-2">
                <Suspense fallback={<ChartsSkeleton />}>
                  <AnalyticsSection userId={user.id} />
                </Suspense>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/find-jobs"
                className="inline-flex items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90"
              >
                Find more jobs
              </Link>
              <Link
                href="/profile"
                className="inline-flex items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary"
              >
                Update profile
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
