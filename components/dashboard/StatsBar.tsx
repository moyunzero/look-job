import { StatsCard } from "@/components/dashboard/StatsCard";
import type { StatCardData } from "@/lib/mock-dashboard";

type StatsBarProps = {
  stats: StatCardData[];
};

export function StatsBar({ stats }: StatsBarProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat, index) => (
        <StatsCard
          key={index}
          label={stat.label}
          value={stat.value}
          trend={stat.trend}
          trendPositive={stat.trendPositive}
        />
      ))}
    </div>
  );
}
