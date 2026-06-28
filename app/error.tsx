"use client";

import { useEffect } from "react";
import Link from "next/link";

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-full flex-col bg-background">
      <header className="border-b border-border bg-surface px-6 py-4 lg:px-8">
        <Link href="/" className="inline-block">
          <span className="text-lg font-semibold text-text-primary">LookJob</span>
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-error/10 text-4xl text-error">
            ⚠️
          </div>

          <h1 className="text-2xl font-semibold text-text-primary">Something went wrong</h1>
          <p className="mt-3 text-sm text-text-secondary">
            We encountered an unexpected error. Our team has been notified.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              onClick={reset}
              className="inline-flex items-center justify-center rounded-md bg-accent px-6 py-2.5 text-sm font-medium text-accent-foreground hover:opacity-90"
            >
              Try again
            </button>
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-md border border-border bg-surface px-6 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-secondary"
            >
              Go to Dashboard
            </Link>
          </div>

          <p className="mt-6 text-[10px] text-text-muted">
            Error ID: {error.digest ?? "unknown"}
          </p>
        </div>
      </main>
    </div>
  );
}
