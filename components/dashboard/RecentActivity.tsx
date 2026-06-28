import Link from "next/link";
import { RelativeTime } from "@/components/ui/RelativeTime";

type ActivityItem = {
  id: string | number;
  type: "search" | "research" | "applied";
  message: string;
  at: string;
  href?: string;
};

function activityDotClass(type: ActivityItem["type"]): string {
  if (type === "search") return "bg-info";
  if (type === "applied") return "bg-accent";
  return "bg-success";
}

type RecentActivityProps = {
  items: ActivityItem[];
};

export function RecentActivity({ items }: RecentActivityProps) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-text-primary">Recent Activity</div>
        <Link href="/find-jobs" className="text-xs text-accent hover:underline">
          View all
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-text-muted">No recent activity yet. Start by finding jobs.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => {
            const targetHref = item.href || "/find-jobs";
            return (
              <li key={item.id} className="flex items-start gap-3 text-sm">
                <span
                  className={`mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${activityDotClass(item.type)}`}
                  aria-hidden
                />
                <Link href={targetHref} className="flex-1 text-text-primary hover:text-accent">
                  {item.message}
                  <RelativeTime iso={item.at} className="ml-2 text-xs text-text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
