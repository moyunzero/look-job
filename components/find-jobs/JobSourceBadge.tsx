import type { JobSource } from "@/types";

type JobSourceBadgeProps = {
  source: JobSource;
  provider?: string | null;
};

function formatProvider(p?: string | null): string | null {
  if (!p) return null;
  if (p === "adzuna") return "Adzuna";
  if (p === "remoteok") return "RemoteOK";
  // Title case for others
  return p.charAt(0).toUpperCase() + p.slice(1);
}

export function JobSourceBadge({ source, provider }: JobSourceBadgeProps) {
  const prov = formatProvider(provider);

  if (source === "url") {
    return (
      <span className="inline-flex rounded-full bg-surface-secondary px-2 py-0.5 text-xs font-medium text-text-secondary">
        URL
      </span>
    );
  }

  if (prov) {
    return (
      <span className="inline-flex rounded-full bg-info-lightest px-2 py-0.5 text-xs font-medium text-info-foreground">
        {prov}
      </span>
    );
  }

  return (
    <span className="inline-flex rounded-full bg-info-lightest px-2 py-0.5 text-xs font-medium text-info-foreground">
      Search
    </span>
  );
}
