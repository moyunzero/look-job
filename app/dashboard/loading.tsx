import { AppNavbar } from "@/components/layout/AppNavbar";

export default function DashboardLoading() {
  return (
    <div className="min-h-full bg-background">
      <AppNavbar active="dashboard" />

      <main className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-8 lg:px-8">
        <div>
          <div className="h-5 w-24 rounded bg-surface-secondary" />
          <div className="mt-2 h-4 w-48 rounded bg-surface-secondary" />
        </div>

        {/* Stats skeleton */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border bg-surface p-6 shadow-card animate-pulse">
              <div className="h-3 w-20 rounded bg-surface-secondary" />
              <div className="mt-4 h-8 w-16 rounded bg-surface-secondary" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Activity skeleton */}
          <div className="lg:col-span-1">
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-card animate-pulse">
              <div className="h-4 w-32 rounded bg-surface-secondary" />
              <div className="mt-4 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-4 w-full rounded bg-surface-secondary" />
                ))}
              </div>
            </div>
          </div>

          {/* Charts skeleton */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-card animate-pulse">
              <div className="mb-4 h-4 w-40 rounded bg-surface-secondary" />
              <div className="h-64 rounded bg-surface-secondary" />
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6 shadow-card animate-pulse">
              <div className="mb-4 h-4 w-40 rounded bg-surface-secondary" />
              <div className="h-64 rounded bg-surface-secondary" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
