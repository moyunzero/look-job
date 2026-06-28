import { CompanyAvatar } from "@/components/find-jobs/CompanyAvatar";
import { JobSourceBadge } from "@/components/find-jobs/JobSourceBadge";
import { MatchScoreBar } from "@/components/find-jobs/MatchScoreBar";

const PREVIEW = {
  company: "Vercel",
  role: "Senior Frontend Engineer",
  matchScore: 96,
  source: "search" as const,
  provider: "adzuna" as const,
  matchReason:
    "Your React and Next.js experience maps directly to this role. Strong TypeScript background and production UI work align with their frontend platform team.",
  matchedSkills: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
  missingSkills: ["GraphQL", "Edge Runtime"],
};

function SkillBadge({ skill, tone }: { skill: string; tone: "match" | "missing" }) {
  const toneClass =
    tone === "match"
      ? "bg-success-lightest text-success-foreground"
      : "bg-error-lightest text-error-foreground";
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${toneClass}`}>
      {skill}
    </span>
  );
}

export function MatchScorePreview() {
  return (
    <div className="bg-background p-6">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <CompanyAvatar company={PREVIEW.company} index={0} />
            <div>
              <div className="text-lg font-semibold text-text-primary">{PREVIEW.role}</div>
              <div className="mt-1 text-sm text-text-secondary">{PREVIEW.company}</div>
              <div className="mt-2">
                <JobSourceBadge source={PREVIEW.source} provider={PREVIEW.provider} />
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:min-w-[200px]">
            <div className="flex items-center gap-3">
              <span className="text-sm text-text-secondary">Match</span>
              <span className="text-2xl font-semibold tabular-nums text-text-primary">
                {PREVIEW.matchScore}
              </span>
              <span className="text-sm text-text-muted">/ 100</span>
            </div>
            <MatchScoreBar score={PREVIEW.matchScore} />
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-border bg-surface-secondary p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">
            AI Match Reasoning
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-text-primary">{PREVIEW.matchReason}</p>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-medium uppercase tracking-wide text-success-foreground">
                Skills you have
              </div>
              <div className="flex flex-wrap gap-2">
                {PREVIEW.matchedSkills.map((skill) => (
                  <SkillBadge key={skill} skill={skill} tone="match" />
                ))}
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-medium uppercase tracking-wide text-error-foreground">
                Skills to develop
              </div>
              <div className="flex flex-wrap gap-2">
                {PREVIEW.missingSkills.map((skill) => (
                  <SkillBadge key={skill} skill={skill} tone="missing" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
