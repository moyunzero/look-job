import { StatsBar } from "@/components/dashboard/StatsBar";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { AnalyticsCharts } from "@/components/dashboard/AnalyticsCharts";
import {
  mockActivity,
  mockJobsOverTime,
  mockResearchActivity,
  mockScoreDistribution,
  mockStats,
  mockTailoringActivity,
} from "@/lib/mock-dashboard";

export function DashboardPreview() {
  return (
    <div className="bg-background p-6">
      <div className="mb-4">
        <div className="text-sm font-semibold text-text-primary">Dashboard</div>
        <p className="mt-1 text-xs text-text-secondary">Welcome back, Friend.</p>
      </div>
      <div className="flex flex-col gap-4">
        <StatsBar stats={mockStats} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1">
            <RecentActivity items={mockActivity.slice(0, 4)} />
          </div>
          <div className="lg:col-span-2">
            <AnalyticsCharts
              jobsOverTime={mockJobsOverTime}
              researchActivity={mockResearchActivity}
              tailoringActivity={mockTailoringActivity}
              scoreDist={mockScoreDistribution}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
