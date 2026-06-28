"use client";

import { useTransition } from "react";
import { signOut } from "@/actions/auth";
import { isPostHogEnabled, posthog } from "@/lib/posthog-client";

type SignOutButtonProps = {
  className?: string;
};

export function SignOutButton({ className }: SignOutButtonProps) {
  const [pending, startTransition] = useTransition();

  function handleSignOut() {
    if (isPostHogEnabled()) {
      posthog.reset();
    }

    startTransition(() => {
      void signOut();
    });
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={pending}
      className={className}
    >
      Sign out
    </button>
  );
}
