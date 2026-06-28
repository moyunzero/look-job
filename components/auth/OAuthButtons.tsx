import { initiateGoogleOAuth, initiateGithubOAuth } from "@/actions/auth";

type OAuthButtonsProps = {
  providers: string[];
};

export function OAuthButtons({ providers }: OAuthButtonsProps) {
  const showGoogle = providers.includes("google");
  const showGithub = providers.includes("github");

  if (!showGoogle && !showGithub) {
    return (
      <p className="text-sm text-text-secondary">
        OAuth sign-in is not configured yet. Enable Google or GitHub in your
        InsForge project settings.
      </p>
    );
  }

  const buttonClass =
    "w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:bg-surface-secondary";

  return (
    <div className="flex flex-col gap-3">
      {showGoogle && (
        <form action={initiateGoogleOAuth}>
          <button type="submit" className={buttonClass}>
            Continue with Google
          </button>
        </form>
      )}
      {showGithub && (
        <form action={initiateGithubOAuth}>
          <button type="submit" className={buttonClass}>
            Continue with GitHub
          </button>
        </form>
      )}
    </div>
  );
}
