import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { Footer } from "@/components/layout/Footer";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-full flex-col bg-background">
      <header className="border-b border-border bg-surface px-6 py-4 lg:px-8">
        <Logo />
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 lg:px-8">
        <h1 className="text-2xl font-semibold text-text-primary">Privacy Policy</h1>
        <p className="mt-2 text-sm text-text-muted">Last updated: June 28, 2026</p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-text-secondary">
          <section>
            <h2 className="text-base font-semibold text-text-primary">What we collect</h2>
            <p className="mt-2">
              When you use LookJob, we store your profile information, uploaded resume, job search
              history, match scores, and company research results linked to your account.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-text-primary">How we use it</h2>
            <p className="mt-2">
              Your data powers job matching, resume generation, and company research inside the app.
              We do not sell your personal information to third parties.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-text-primary">Third-party services</h2>
            <p className="mt-2">
              LookJob uses authentication, database hosting, analytics, job board APIs, and AI
              providers to operate the service. Each provider processes only what is needed to
              deliver the feature you use.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-text-primary">Your choices</h2>
            <p className="mt-2">
              You can update or delete profile data from your account settings and profile page.
              Contact us if you need help removing your account entirely.
            </p>
          </section>
        </div>

        <Link
          href="/"
          className="mt-10 inline-flex text-sm font-medium text-accent hover:underline"
        >
          ← Back to homepage
        </Link>
      </main>

      <Footer />
    </div>
  );
}
