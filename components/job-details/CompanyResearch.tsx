"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type CompanyResearchData = {
  companyOverview: string;
  techStack: string[];
  culture: string[];
  whyThisRole: string;
  yourEdge: string[];
  gapsToAddress: string[];
  smartQuestions: string[];
  interviewPrep: string[];
  sources: string[];
};

type Props = {
  jobId: string;
  initialResearch: CompanyResearchData | null | undefined;
};

function CollapsibleSection({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-border pb-4 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-3 text-left"
        aria-expanded={open}
      >
        <span className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
          {title}
        </span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`shrink-0 text-text-muted transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        >
          <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && <div className="mt-2 text-sm text-text-primary">{children}</div>}
    </div>
  );
}

function TagList({ items }: { items: string[] }) {
  if (!items.length) return <span className="text-sm text-text-muted">—</span>;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item, i) => (
        <span
          key={i}
          className="inline-flex rounded-full bg-surface-secondary px-3 py-1 text-xs text-text-primary"
        >
          {item}
        </span>
      ))}
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  if (!items.length) return <span className="text-sm text-text-muted">—</span>;
  return (
    <ul className="list-disc pl-5 text-sm text-text-primary space-y-1">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

function sourceLabel(value: string): { href: string | null; label: string } {
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return { href: value, label: url.hostname };
    }
  } catch {
    // not a URL — show as plain text (LLM sometimes returns descriptions)
  }
  return { href: null, label: value };
}

export function CompanyResearch({ jobId, initialResearch }: Props) {
  const router = useRouter();
  const [isResearching, setIsResearching] = useState(false);
  const [research, setResearch] = useState<CompanyResearchData | null | undefined>(initialResearch);
  const [prevInitialResearch, setPrevInitialResearch] = useState(initialResearch);
  if (initialResearch !== prevInitialResearch) {
    setPrevInitialResearch(initialResearch);
    setResearch(initialResearch);
  }

  async function handleResearch() {
    setIsResearching(true);
    try {
      const res = await fetch("/api/agent/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        research?: CompanyResearchData;
        error?: string;
      };

      if (res.ok && data.success) {
        if (data.research) {
          setResearch(data.research);
        }
        router.refresh();
      } else {
        alert(data.error || "Research failed. Please try again.");
      }
    } catch {
      alert("Research failed. Please try again.");
    } finally {
      setIsResearching(false);
    }
  }

  if (research) {
    return (
      <div className="mt-6 rounded-2xl border border-border bg-surface p-6 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">Company Research</h2>
            <span className="rounded-full bg-success-lightest px-2 py-0.5 text-xs font-medium text-success-foreground">Done</span>
          </div>
          <button
            type="button"
            onClick={handleResearch}
            disabled={isResearching}
            className="text-xs text-accent hover:underline disabled:opacity-60"
          >
            {isResearching ? "Refreshing..." : "Re-research"}
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <CollapsibleSection title="Company Overview" defaultOpen>
            <p className="whitespace-pre-wrap">{research.companyOverview || "—"}</p>
          </CollapsibleSection>

          <CollapsibleSection title="Tech Stack" defaultOpen>
            <TagList items={research.techStack} />
          </CollapsibleSection>

          <CollapsibleSection title="Culture">
            <BulletList items={research.culture} />
          </CollapsibleSection>

          <CollapsibleSection title="Why This Role">
            <p className="whitespace-pre-wrap">{research.whyThisRole || "—"}</p>
          </CollapsibleSection>

          <CollapsibleSection title="Your Edge">
            <BulletList items={research.yourEdge} />
          </CollapsibleSection>

          <CollapsibleSection title="Gaps to Address">
            <BulletList items={research.gapsToAddress} />
          </CollapsibleSection>

          <CollapsibleSection title="Smart Questions">
            <BulletList items={research.smartQuestions} />
          </CollapsibleSection>

          <CollapsibleSection title="Interview Prep">
            <BulletList items={research.interviewPrep} />
          </CollapsibleSection>

          {research.sources?.length ? (
            <div className="text-xs text-text-muted">
              Sources:{" "}
              {research.sources.map((s, i) => {
                const { href, label } = sourceLabel(s);
                if (href) {
                  return (
                    <a
                      key={i}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mr-2 underline hover:text-accent"
                    >
                      {label}
                    </a>
                  );
                }
                return (
                  <span key={i} className="mr-2">
                    {label}
                  </span>
                );
              })}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-2xl border border-border bg-surface p-6 shadow-card">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-text-secondary">Company Research</h2>
      <p className="mt-2 text-sm text-text-secondary">
        Research the company using their public website to get an AI-generated dossier (overview, tech stack, culture, why this role, interview prep).
      </p>
      <button
        type="button"
        onClick={handleResearch}
        disabled={isResearching}
        className="mt-4 inline-flex items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-60"
      >
        {isResearching ? "Researching..." : "Research Company"}
      </button>
      <p className="mt-2 text-xs text-text-muted">Uses a single Browserbase session + LLM synthesis.</p>
    </div>
  );
}
