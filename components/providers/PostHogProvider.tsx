"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { initPostHog, isPostHogEnabled, posthog } from "@/lib/posthog-client";

type PostHogProviderProps = {
  children: React.ReactNode;
  userId: string | null;
};

export function PostHogProvider({ children, userId }: PostHogProviderProps) {
  const pathname = usePathname();

  useEffect(() => {
    initPostHog();
  }, []);

  useEffect(() => {
    if (!isPostHogEnabled()) {
      return;
    }

    if (userId) {
      posthog.identify(userId);
    } else {
      posthog.reset();
    }
  }, [userId]);

  useEffect(() => {
    if (!isPostHogEnabled() || !pathname) {
      return;
    }

    posthog.capture("$pageview", { $current_url: window.location.href });
  }, [pathname]);

  return children;
}
