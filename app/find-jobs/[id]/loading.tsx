export default function JobDetailsLoading() {
  return (
    <div className="min-h-full bg-background">
      <div className="mx-auto max-w-[1440px] px-6 py-8 lg:px-8">
        <div className="h-4 w-28 rounded bg-surface-secondary" />

        <div className="mt-4 rounded-2xl border border-border bg-surface p-6 shadow-card animate-pulse">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl bg-surface-secondary" />
            <div className="flex-1 space-y-3">
              <div className="h-6 w-3/5 rounded bg-surface-secondary" />
              <div className="h-4 w-2/5 rounded bg-surface-secondary" />
            </div>
            <div className="h-10 w-24 rounded bg-surface-secondary" />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-lg border border-border p-4">
                <div className="h-3 w-16 rounded bg-surface-secondary" />
                <div className="mt-2 h-5 w-20 rounded bg-surface-secondary" />
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-6">
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-card animate-pulse">
            <div className="mb-3 h-4 w-32 rounded bg-surface-secondary" />
            <div className="space-y-2">
              <div className="h-3 w-full rounded bg-surface-secondary" />
              <div className="h-3 w-5/6 rounded bg-surface-secondary" />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6 shadow-card animate-pulse">
            <div className="mb-3 h-4 w-24 rounded bg-surface-secondary" />
            <div className="h-32 rounded bg-surface-secondary" />
          </div>
        </div>
      </div>
    </div>
  );
}
