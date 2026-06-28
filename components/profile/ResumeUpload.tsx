"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { saveProfile, uploadResume } from "@/actions/profile";
import type { ProfileFormData } from "@/types";

type ResumeUploadProps = {
  initialFileName?: string | null;
  hasResume?: boolean;
  currentForm: ProfileFormData;
  onResumeUploaded?: () => void;
  onProfileExtracted?: (data: ProfileFormData) => void;
};

export function ResumeUpload({
  initialFileName,
  hasResume = false,
  currentForm,
  onResumeUploaded,
  onProfileExtracted,
}: ResumeUploadProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(
    initialFileName ?? null,
  );
  const [dragOver, setDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [generateSuccess, setGenerateSuccess] = useState(false);
  const [downloadVersion, setDownloadVersion] = useState(0);
  const [isUploading, startUploadTransition] = useTransition();
  const [isExtracting, setIsExtracting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const resumeReady = hasResume || Boolean(fileName);

  function handleFile(file: File | undefined) {
    if (!file || file.type !== "application/pdf") {
      setUploadError("Only PDF files are supported.");
      return;
    }

    setUploadError(null);
    setExtractError(null);
    setGenerateError(null);
    setGenerateSuccess(false);

    startUploadTransition(async () => {
      const formData = new FormData();
      formData.append("resume", file);

      const result = await uploadResume(formData);

      if (result.success) {
        setFileName(result.fileName ?? file.name);
        onResumeUploaded?.();
        router.refresh();
        return;
      }

      setUploadError(result.error ?? "Failed to upload resume.");
    });
  }

  async function handleExtract() {
    setExtractError(null);
    setIsExtracting(true);

    try {
      const response = await fetch("/api/resume/extract", { method: "POST" });
      const data = (await response.json()) as {
        success?: boolean;
        profile?: ProfileFormData;
        error?: string;
      };

      if (!response.ok || !data.success || !data.profile) {
        setExtractError(
          data.error ?? "Failed to extract profile from resume.",
        );
        return;
      }

      onProfileExtracted?.(data.profile);
    } catch {
      setExtractError("Failed to extract profile from resume.");
    } finally {
      setIsExtracting(false);
    }
  }

  async function handleGenerate() {
    setGenerateError(null);
    setGenerateSuccess(false);
    setIsGenerating(true);

    try {
      const saveResult = await saveProfile(currentForm);
      if (!saveResult.success) {
        setGenerateError(
          saveResult.error ?? "Save your profile before generating a resume.",
        );
        return;
      }

      const response = await fetch("/api/resume/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ form: currentForm }),
      });

      const contentType = response.headers.get("content-type") ?? "";

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string;
        };
        setGenerateError(
          data.error ?? "Failed to generate resume from profile.",
        );
        return;
      }

      if (!contentType.includes("application/pdf")) {
        setGenerateError("Failed to generate resume from profile.");
        return;
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = "resume.pdf";
      anchor.click();
      URL.revokeObjectURL(objectUrl);

      setFileName("resume.pdf");
      setGenerateSuccess(true);
      setDownloadVersion(Date.now());
      onResumeUploaded?.();
      router.refresh();
    } catch {
      setGenerateError("Failed to generate resume from profile.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleDownload(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    setGenerateError(null);

    try {
      const response = await fetch(downloadHref);
      if (!response.ok) {
        setGenerateError("Could not download resume. Try generating again.");
        return;
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = fileName ?? "resume.pdf";
      anchor.click();
      URL.revokeObjectURL(objectUrl);
    } catch {
      setGenerateError("Could not download resume. Try generating again.");
    }
  }

  const downloadHref =
    downloadVersion > 0
      ? `/api/resume/download?v=${downloadVersion}`
      : "/api/resume/download";

  const busy = isUploading || isExtracting || isGenerating;

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
      <h2 className="text-base font-semibold text-text-primary">Resume</h2>

      <div
        role="button"
        tabIndex={0}
        onClick={() => !busy && fileInputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            if (!busy) {
              fileInputRef.current?.click();
            }
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          if (!busy) {
            handleFile(event.dataTransfer.files[0]);
          }
        }}
        className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 transition-colors ${
          dragOver
            ? "border-accent bg-accent-muted"
            : "border-border bg-surface-secondary"
        } ${busy ? "pointer-events-none opacity-60" : ""}`}
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="text-text-muted"
          aria-hidden
        >
          <path d="M12 16V4m0 0L8 8m4-4 4 4" strokeLinecap="round" />
          <path
            d="M4 14v4a2 2 0 002 2h12a2 2 0 002-2v-4"
            strokeLinecap="round"
          />
        </svg>
        <p className="mt-3 text-sm font-medium text-text-primary">
          {isUploading
            ? "Uploading..."
            : isExtracting
              ? "Extracting profile..."
              : isGenerating
                ? "Generating resume..."
                : (fileName ?? "Click to upload or drag and drop")}
        </p>
        <p className="mt-1 text-xs text-text-muted">PDF only, max 5MB</p>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          disabled={busy}
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
      </div>

      {uploadError && (
        <p className="mt-2 text-sm text-error">{uploadError}</p>
      )}
      {extractError && (
        <p className="mt-2 text-sm text-error">{extractError}</p>
      )}
      {generateError && (
        <p className="mt-2 text-sm text-error">{generateError}</p>
      )}

      {generateSuccess && (
        <p className="mt-2 rounded-md bg-success-lightest px-4 py-3 text-sm text-success-foreground">
          Resume generated and saved to your account.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
          className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary disabled:opacity-60"
        >
          Select Resume
        </button>
        {resumeReady && (
          <button
            type="button"
            disabled={busy}
            onClick={handleExtract}
            className="rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary disabled:opacity-60"
          >
            {isExtracting ? "Extracting..." : "Extract from Resume"}
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={handleGenerate}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60"
        >
          {isGenerating ? "Generating..." : "Generate Resume from Profile"}
        </button>
        {resumeReady && (
          <a
            href={downloadHref}
            onClick={handleDownload}
            className="inline-flex items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-secondary"
          >
            Download Resume
          </a>
        )}
        <p className="w-full text-xs text-text-muted">
          Uses the profile fields below (saved automatically before generating).
        </p>
      </div>
    </div>
  );
}
