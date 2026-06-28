import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppNavbar } from "@/components/layout/AppNavbar";
import { JobSourceBadge } from "@/components/find-jobs/JobSourceBadge";
import { MatchScoreBar } from "@/components/find-jobs/MatchScoreBar";
import { CompanyResearch } from "@/components/job-details/CompanyResearch";
import { JobApplyPanel } from "@/components/job-details/JobApplyPanel";
import { RelativeTime } from "@/components/ui/RelativeTime";
import { parseCompanyResearch } from "@/lib/company-research-parse";
import { getCurrentUser } from "@/lib/auth";
import { formatSalaryDisplay } from "@/lib/jobs";
import { getJobForUser } from "@/lib/jobs-server";
import { getProfileForUser } from "@/lib/profile-server";

type JobDetailsPageProps = {
  params: Promise<{ id: string }>;
};

function InfoCard({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface-secondary p-4">
      <div className="text-xs uppercase tracking-wide text-text-secondary">{label}</div>
      <div className="mt-1 text-sm font-medium text-text-primary">{value ?? "—"}</div>
    </div>
  );
}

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

export default async function JobDetailsPage({ params }: JobDetailsPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const job = await getJobForUser(user.id, id);

  if (!job) {
    notFound();
  }

  const { resumePdfUrl } = await getProfileForUser(user.id, user.email ?? "");
  const hasBaseResume = Boolean(resumePdfUrl);

  const applyUrl = job.external_apply_url || job.source_url || "#";

  return (
    <div className="min-h-full bg-background">
      <AppNavbar active="find-jobs" />

      <main className="mx-auto flex max-w-[1440px] flex-col gap-6 px-6 py-8 lg:px-8">
        <Link
          href="/find-jobs"
          className="text-sm font-medium text-text-secondary hover:text-accent"
        >
          ← Back to Jobs
        </Link>

        {/* Header */}
        <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6 shadow-card lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent-muted text-lg font-semibold text-accent">
              {job.company.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-xl font-semibold text-text-primary">{job.title}</h1>
                <JobSourceBadge source={job.source} provider={job.provider} />
              </div>
              <p className="mt-1 text-base text-text-secondary">{job.company}</p>
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 lg:items-end">
            <div className="flex items-center gap-3">
              <span className="text-sm text-text-secondary">Match</span>
              <span className="text-2xl font-semibold tabular-nums text-text-primary">{job.match_score ?? 0}</span>
              <span className="text-sm text-text-muted">/ 100</span>
            </div>
            <MatchScoreBar score={job.match_score ?? 0} />
          </div>
        </div>

        {/* Info row */}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <InfoCard label="Salary Est." value={formatSalaryDisplay(job.salary)} />
          <InfoCard label="Location" value={job.location} />
          <InfoCard label="Job Type" value={job.job_type} />
          <InfoCard label="Date Found" value={<RelativeTime iso={job.found_at} />} />
        </div>

        {/* AI Match Reasoning */}
        <div className="mt-6 rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">AI Match Reasoning</h2>
          <p className="mt-3 text-sm leading-relaxed text-text-primary">
            {job.match_reason || "No match reasoning available."}
          </p>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-medium uppercase tracking-wide text-success-foreground">Skills you have</div>
              <div className="flex flex-wrap gap-2">
                {(job.matched_skills?.length ?? 0) > 0 ? (
                  job.matched_skills!.map((s) => <SkillBadge key={s} skill={s} tone="match" />)
                ) : (
                  <span className="text-sm text-text-muted">—</span>
                )}
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-medium uppercase tracking-wide text-error-foreground">Skills to develop</div>
              <div className="flex flex-wrap gap-2">
                {(job.missing_skills?.length ?? 0) > 0 ? (
                  job.missing_skills!.map((s) => <SkillBadge key={s} skill={s} tone="missing" />)
                ) : (
                  <span className="text-sm text-text-muted">—</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Job Description */}
        <div className="mt-6 rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">Job Description</h2>
          <div className="prose prose-sm mt-3 max-w-none text-sm text-text-primary">
            {job.about_role ? (
              <p className="whitespace-pre-wrap">{job.about_role}</p>
            ) : (
              <p className="text-text-muted">No description provided.</p>
            )}
          </div>
        </div>

        {/* Company Research — interactive, renders full dossier when available */}
        <CompanyResearch
          jobId={id}
          initialResearch={parseCompanyResearch(job.company_research)}
        />

        <JobApplyPanel
          jobId={id}
          company={job.company}
          applyUrl={applyUrl}
          hasBaseResume={hasBaseResume}
          tailoredResumeAt={job.tailored_resume_at}
          appliedAt={job.applied_at}
        />
      </main>
    </div>
  );
}
