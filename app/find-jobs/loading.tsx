import { AppNavbar } from "@/components/layout/AppNavbar";

export default function FindJobsLoading() {
  return (
    <div className="min-h-full bg-background">
      <AppNavbar active="find-jobs" />

      <main className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-8 lg:px-8">
        {/* Search controls skeleton */}
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-card animate-pulse">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="h-9 rounded bg-surface-secondary" />
            <div className="h-9 rounded bg-surface-secondary" />
            <div className="h-9 rounded bg-surface-secondary" />
          </div>
        </div>

        {/* Table skeleton */}
        <div className="rounded-2xl border border-border bg-surface shadow-card">
          <div className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="h-4 w-32 rounded bg-surface-secondary" />
              <div className="h-8 w-48 rounded bg-surface-secondary" />
            </div>

            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 border-t border-border py-4 first:border-t-0">
                  <div className="h-8 w-8 rounded-md bg-surface-secondary" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-3/4 rounded bg-surface-secondary" />
                    <div className="h-3 w-1/2 rounded bg-surface-secondary" />
                  </div>
                  <div className="h-4 w-16 rounded bg-surface-secondary" />
                  <div className="h-4 w-20 rounded bg-surface-secondary" />
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border px-6 py-4 text-sm">
            <div className="h-4 w-40 rounded bg-surface-secondary" />
            <div className="flex gap-2">
              <div className="h-8 w-20 rounded bg-surface-secondary" />
              <div className="h-8 w-20 rounded bg-surface-secondary" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
