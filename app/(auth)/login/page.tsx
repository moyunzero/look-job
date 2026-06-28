import Link from "next/link";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { Logo } from "@/components/layout/Logo";
import { createInsforgeServer } from "@/lib/insforge-server";

const errorMessages: Record<string, string> = {
  oauth_failed: "Sign in was cancelled or failed. Please try again.",
  missing_verifier: "Your sign-in session expired. Please try again.",
  exchange_failed: "Could not complete sign in. Please try again.",
  oauth_init_failed: "Could not start sign in. Please try again.",
};

type LoginPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;
  const insforge = await createInsforgeServer();
  const { data: authConfig } = await insforge.auth.getPublicAuthConfig();
  const providers = authConfig?.oAuthProviders ?? [];

  return (
    <div className="flex min-h-full flex-col bg-background">
      <header className="border-b border-border bg-surface px-6 py-4 lg:px-8">
        <Logo />
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
            <h1 className="text-base font-semibold text-text-primary">
              Sign in to LookJob
            </h1>
            <p className="mt-2 text-sm text-text-secondary">
              Find jobs, research companies, and apply with confidence.
            </p>

            {error && errorMessages[error] && (
              <p className="mt-4 rounded-md bg-accent-muted px-3 py-2 text-sm text-accent">
                {errorMessages[error]}
              </p>
            )}

            <div className="mt-6">
              <OAuthButtons providers={providers} />
            </div>
          </div>

          <p className="mt-6 text-center text-sm text-text-muted">
            <Link
              href="/"
              className="text-text-secondary transition-colors hover:text-text-primary"
            >
              Back to homepage
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
