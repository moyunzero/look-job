import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { getCurrentUser } from "@/lib/auth";

export default async function NotFound() {
  const user = await getCurrentUser();

  return (
    <div className="flex min-h-full flex-col bg-background">
      <header className="border-b border-border bg-surface px-6 py-4 lg:px-8">
        <Logo />
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-accent-muted text-4xl text-accent">
            🔍
          </div>

          <h1 className="text-4xl font-semibold text-text-primary">Page not found</h1>
          <p className="mt-3 text-sm text-text-secondary">
            The page you are looking for doesn&apos;t exist or may have been moved.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center rounded-md bg-accent px-6 py-2.5 text-sm font-medium text-accent-foreground hover:opacity-90"
                >
                  Go to Dashboard
                </Link>
                <Link
                  href="/find-jobs"
                  className="inline-flex items-center justify-center rounded-md border border-border bg-surface px-6 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-secondary"
                >
                  Find jobs
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-md bg-accent px-6 py-2.5 text-sm font-medium text-accent-foreground hover:opacity-90"
                >
                  Sign in
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center rounded-md border border-border bg-surface px-6 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-secondary"
                >
                  Back to homepage
                </Link>
              </>
            )}
          </div>

          <p className="mt-8 text-xs text-text-muted">
            If you believe this is an error, try refreshing or going back.
          </p>
        </div>
      </main>
    </div>
  );
}
