"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type JobApplyPanelProps = {
  jobId: string;
  company: string;
  applyUrl: string;
  hasBaseResume: boolean;
  tailoredResumeAt: string | null;
  appliedAt: string | null;
};

async function triggerPdfDownload(url: string, fileName: string) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Download failed");
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(objectUrl);
}

export function JobApplyPanel({
  jobId,
  company,
  applyUrl,
  hasBaseResume,
  tailoredResumeAt,
  appliedAt,
}: JobApplyPanelProps) {
  const router = useRouter();
  const [isTailoring, setIsTailoring] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tailoredAt, setTailoredAt] = useState(tailoredResumeAt);
  const [applied, setApplied] = useState(appliedAt);

  const safeCompany = company.replace(/[^\w.-]+/g, "-").slice(0, 40);
  const tailoredDownloadUrl = `/api/resume/download?jobId=${jobId}`;

  async function handleTailor() {
    setError(null);
    setIsTailoring(true);

    try {
      const response = await fetch("/api/resume/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const data = (await response.json()) as {
        success?: boolean;
        tailoredAt?: string;
        error?: string;
      };

      if (!response.ok || !data.success) {
        setError(data.error ?? "Failed to tailor resume.");
        return;
      }

      setTailoredAt(data.tailoredAt ?? new Date().toISOString());
      router.refresh();
    } catch {
      setError("Failed to tailor resume.");
    } finally {
      setIsTailoring(false);
    }
  }

  async function handleApplyWithLookJob() {
    setError(null);
    setIsApplying(true);

    try {
      const response = await fetch("/api/jobs/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });
      const data = (await response.json()) as {
        success?: boolean;
        applyUrl?: string;
        downloadUrl?: string;
        appliedAt?: string;
        error?: string;
      };

      if (!response.ok || !data.success || !data.downloadUrl || !data.applyUrl) {
        setError(data.error ?? "Failed to prepare application.");
        return;
      }

      await triggerPdfDownload(data.downloadUrl, `${safeCompany}-resume.pdf`);
      window.open(data.applyUrl, "_blank", "noopener,noreferrer");

      setApplied(data.appliedAt ?? new Date().toISOString());
      if (!tailoredAt) {
        setTailoredAt(new Date().toISOString());
      }
      router.refresh();
    } catch {
      setError("Failed to prepare application.");
    } finally {
      setIsApplying(false);
    }
  }

  const busy = isTailoring || isApplying;

  return (
    <div className="mt-6 space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">
            Tailored Resume
          </h2>
          {tailoredAt && (
            <span className="inline-flex rounded-full bg-accent-muted px-2 py-0.5 text-xs font-medium text-accent">
              Tailored
            </span>
          )}
          {applied && (
            <span className="inline-flex rounded-full bg-success-lightest px-2 py-0.5 text-xs font-medium text-success-foreground">
              Applied
            </span>
          )}
        </div>

        <p className="mt-3 text-sm text-text-secondary">
          {hasBaseResume
            ? "Generate a resume version optimized for this role, then apply with your tailored PDF ready to upload."
            : "Add or generate a base resume on your Profile page before tailoring for this job."}
        </p>

        {error && <p className="mt-3 text-sm text-error">{error}</p>}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy || !hasBaseResume}
            onClick={handleTailor}
            className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary disabled:opacity-60"
          >
            {isTailoring ? "Tailoring..." : "Tailor Resume for This Role"}
          </button>
          {tailoredAt && (
            <a
              href={tailoredDownloadUrl}
              className="inline-flex items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary"
            >
              Download Tailored Resume
            </a>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          disabled={busy || !hasBaseResume || applyUrl === "#"}
          onClick={handleApplyWithLookJob}
          className="inline-flex w-full items-center justify-center rounded-md bg-accent px-6 py-3 text-base font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60 sm:w-auto"
        >
          {isApplying ? "Preparing..." : "Apply with LookJob"}
        </button>
        <a
          href={applyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center rounded-md border border-border bg-surface px-6 py-3 text-base font-medium text-text-primary hover:bg-surface-secondary sm:w-auto"
        >
          View Job Post
        </a>
      </div>
      <p className="text-xs text-text-muted">
        Apply with LookJob downloads your tailored resume and opens the company&apos;s application page.
        Upload the PDF on their site to complete your application.
      </p>
    </div>
  );
}
