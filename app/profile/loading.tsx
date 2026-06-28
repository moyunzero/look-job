import { AppNavbar } from "@/components/layout/AppNavbar";

export default function ProfileLoading() {
  return (
    <div className="min-h-full bg-background">
      <AppNavbar active="profile" />

      <main className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-8 lg:px-8">
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-card animate-pulse">
          <div className="flex items-start gap-6">
            <div className="h-20 w-20 rounded-full bg-surface-secondary" />
            <div className="flex-1 space-y-3">
              <div className="h-4 w-32 rounded bg-surface-secondary" />
              <div className="h-3 w-48 rounded bg-surface-secondary" />
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border bg-surface p-6 shadow-card animate-pulse">
              <div className="mb-4 h-4 w-28 rounded bg-surface-secondary" />
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, j) => (
                  <div key={j} className="space-y-1.5">
                    <div className="h-3 w-20 rounded bg-surface-secondary" />
                    <div className="h-9 w-full rounded bg-surface-secondary" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
