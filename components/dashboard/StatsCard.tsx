type StatsCardProps = {
  label: string;
  value: string;
  trend: string;
  trendPositive?: boolean;
};

export function StatsCard({ label, value, trend, trendPositive = true }: StatsCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
      <div className="text-xs font-medium uppercase tracking-wide text-text-secondary">{label}</div>
      <div className="mt-3 text-3xl font-semibold tabular-nums text-text-primary">{value}</div>
      {trend && (
        <div
          className={`mt-2 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
            trendPositive
              ? "bg-success-lightest text-success-foreground"
              : "bg-surface-secondary text-text-secondary"
          }`}
        >
          {trendPositive ? "↑" : "↓"} {trend}
        </div>
      )}
    </div>
  );
}
