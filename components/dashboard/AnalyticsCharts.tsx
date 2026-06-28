"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ScoreBucket, TimeSeriesPoint } from "@/lib/analytics";
import { MATCH_THRESHOLD } from "@/lib/utils";
import { useIsClient } from "@/lib/use-is-client";

type AnalyticsChartsProps = {
  jobsOverTime: TimeSeriesPoint[];
  researchActivity: TimeSeriesPoint[];
  tailoringActivity: TimeSeriesPoint[];
  scoreDist: ScoreBucket[];
};

type TooltipPayload = {
  value?: number;
  payload?: TimeSeriesPoint | ScoreBucket;
};

function sumValues(points: TimeSeriesPoint[]): number {
  return points.reduce((acc, p) => acc + p.value, 0);
}

function scoreBucketColor(min: number): string {
  if (min >= 80) return "var(--color-success)";
  if (min >= MATCH_THRESHOLD) return "var(--color-info)";
  if (min >= 60) return "var(--color-warning)";
  return "var(--color-text-muted)";
}

function ChartTooltip({
  active,
  payload,
  label,
  valueLabel,
}: {
  active?: boolean;
  payload?: TooltipPayload[];
  label?: string;
  valueLabel: string;
}) {
  if (!active || !payload?.length) return null;

  const value = payload[0]?.value ?? 0;
  const rawPayload = payload[0]?.payload;
  const displayLabel =
    label ??
    (rawPayload && "range" in rawPayload
      ? `${rawPayload.range}%`
      : rawPayload && "isoKey" in rawPayload
        ? rawPayload.isoKey
        : "");

  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 shadow-card">
      <div className="text-xs font-medium text-text-primary">{displayLabel}</div>
      <div className="mt-1 text-sm font-semibold tabular-nums text-text-primary">
        {value} {valueLabel}
      </div>
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center text-sm text-text-muted">
      <div>No {label} yet.</div>
      <div className="mt-1 text-xs">Run a search in Find Jobs to start seeing trends.</div>
    </div>
  );
}

function ChartHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-4">
      <div className="text-sm font-semibold text-text-primary">{title}</div>
      <div className="mt-0.5 text-xs text-text-muted">{subtitle}</div>
    </div>
  );
}

export function AnalyticsCharts({
  jobsOverTime,
  researchActivity,
  tailoringActivity,
  scoreDist,
}: AnalyticsChartsProps) {
  const mounted = useIsClient();
  const [activeJobsDay, setActiveJobsDay] = useState<string | null>(null);
  const [activeResearchDay, setActiveResearchDay] = useState<string | null>(null);
  const [activeTailoringDay, setActiveTailoringDay] = useState<string | null>(null);
  const [activeScoreRange, setActiveScoreRange] = useState<string | null>(null);

  const jobsTotal = useMemo(() => sumValues(jobsOverTime), [jobsOverTime]);
  const researchTotal = useMemo(() => sumValues(researchActivity), [researchActivity]);
  const tailoringTotal = useMemo(
    () => sumValues(tailoringActivity),
    [tailoringActivity],
  );
  const scoresTotal = useMemo(() => scoreDist.reduce((acc, b) => acc + b.value, 0), [scoreDist]);
  const hasJobs = jobsOverTime.some((p) => p.value > 0);
  const hasResearch = researchActivity.some((p) => p.value > 0);
  const hasTailoring = tailoringActivity.some((p) => p.value > 0);
  const hasScores = scoreDist.some((b) => b.value > 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
        <ChartHeader
          title="Jobs Found Over Time"
          subtitle={`Last 30 days · ${jobsTotal} job${jobsTotal === 1 ? "" : "s"}`}
        />
        <div
          className="chart-root h-64"
          onMouseDown={(event) => event.preventDefault()}
        >
          {!mounted ? (
            <div className="h-full animate-pulse rounded bg-surface-secondary" />
          ) : hasJobs ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                accessibilityLayer={false}
                data={jobsOverTime}
                onMouseLeave={() => setActiveJobsDay(null)}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--color-border)" }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                  tickLine={false}
                  axisLine={false}
                  width={28}
                />
                <Tooltip
                  content={<ChartTooltip valueLabel={jobsTotal === 1 ? "job" : "jobs"} />}
                  cursor={false}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="var(--color-success)"
                  strokeWidth={2}
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    const point = payload as TimeSeriesPoint;
                    const isActive = activeJobsDay === point.isoKey;
                    const hasValue = point.value > 0;

                    if (cx == null || cy == null) return null;

                    return (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isActive ? 6 : hasValue ? 4 : 2}
                        fill={hasValue ? "var(--color-success)" : "var(--color-surface)"}
                        stroke="var(--color-success)"
                        strokeWidth={hasValue ? 2 : 1}
                        onMouseEnter={() => setActiveJobsDay(point.isoKey)}
                      />
                    );
                  }}
                  activeDot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState label="job discoveries" />
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
        <ChartHeader
          title="Company Research Activity"
          subtitle={`Last 7 days · ${researchTotal} researched`}
        />
        <div
          className="chart-root h-64"
          onMouseDown={(event) => event.preventDefault()}
        >
          {!mounted ? (
            <div className="h-full animate-pulse rounded bg-surface-secondary" />
          ) : hasResearch ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                accessibilityLayer={false}
                data={researchActivity}
                onMouseLeave={() => setActiveResearchDay(null)}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--color-border)" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                  tickLine={false}
                  axisLine={false}
                  width={28}
                />
                <Tooltip
                  content={
                    <ChartTooltip valueLabel={researchTotal === 1 ? "company" : "companies"} />
                  }
                  cursor={false}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {researchActivity.map((entry) => {
                    const isActive = activeResearchDay === entry.isoKey;
                    return (
                      <Cell
                        key={entry.isoKey}
                        fill="var(--color-accent)"
                        fillOpacity={entry.value === 0 ? 0.15 : isActive ? 1 : 0.82}
                        onMouseEnter={() => setActiveResearchDay(entry.isoKey)}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState label="company research" />
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
        <ChartHeader
          title="Resume Tailoring Activity"
          subtitle={`Last 7 days · ${tailoringTotal} tailored`}
        />
        <div
          className="chart-root h-64"
          onMouseDown={(event) => event.preventDefault()}
        >
          {!mounted ? (
            <div className="h-full animate-pulse rounded bg-surface-secondary" />
          ) : hasTailoring ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                accessibilityLayer={false}
                data={tailoringActivity}
                onMouseLeave={() => setActiveTailoringDay(null)}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--color-border)" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                  tickLine={false}
                  axisLine={false}
                  width={28}
                />
                <Tooltip
                  content={
                    <ChartTooltip valueLabel={tailoringTotal === 1 ? "resume" : "resumes"} />
                  }
                  cursor={false}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {tailoringActivity.map((entry) => {
                    const isActive = activeTailoringDay === entry.isoKey;
                    return (
                      <Cell
                        key={entry.isoKey}
                        fill="var(--color-info)"
                        fillOpacity={entry.value === 0 ? 0.15 : isActive ? 1 : 0.82}
                        onMouseEnter={() => setActiveTailoringDay(entry.isoKey)}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState label="resume tailoring" />
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card lg:col-span-2">
        <ChartHeader
          title="Match Score Distribution"
          subtitle={`${scoresTotal} scored job${scoresTotal === 1 ? "" : "s"} across all searches`}
        />
        <div
          className="chart-root h-72"
          onMouseDown={(event) => event.preventDefault()}
        >
          {!mounted ? (
            <div className="h-full animate-pulse rounded bg-surface-secondary" />
          ) : hasScores ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                accessibilityLayer={false}
                data={scoreDist}
                onMouseLeave={() => setActiveScoreRange(null)}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis
                  dataKey="range"
                  tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                  tickLine={false}
                  axisLine={{ stroke: "var(--color-border)" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "var(--color-text-secondary)" }}
                  tickLine={false}
                  axisLine={false}
                  width={28}
                />
                <Tooltip
                  content={<ChartTooltip valueLabel={scoresTotal === 1 ? "job" : "jobs"} />}
                  cursor={false}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {scoreDist.map((entry) => {
                    const isActive = activeScoreRange === entry.range;
                    return (
                      <Cell
                        key={entry.range}
                        fill={scoreBucketColor(entry.scoreMin)}
                        fillOpacity={entry.value === 0 ? 0.2 : isActive ? 1 : 0.85}
                        onMouseEnter={() => setActiveScoreRange(entry.range)}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState label="match scores" />
          )}
        </div>
        {hasScores && (
          <p className="mt-3 text-xs text-text-muted">
            Green and blue bars are strong matches (≥{MATCH_THRESHOLD}%).
          </p>
        )}
      </div>
    </div>
  );
}
