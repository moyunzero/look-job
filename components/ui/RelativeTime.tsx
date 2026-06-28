"use client";

import { useSyncExternalStore } from "react";
import { formatRelativeDate } from "@/lib/jobs";
import { useIsClient } from "@/lib/use-is-client";

type RelativeTimeProps = {
  iso: string;
  className?: string;
};

function useRelativeTimeText(iso: string, enabled: boolean): string {
  return useSyncExternalStore(
    (onStoreChange) => {
      if (!enabled) {
        return () => {};
      }
      const id = window.setInterval(onStoreChange, 60_000);
      return () => window.clearInterval(id);
    },
    () => (enabled ? formatRelativeDate(iso) : ""),
    () => "",
  );
}

/** Client-only relative time — avoids SSR/client Date.now() hydration mismatch. */
export function RelativeTime({ iso, className }: RelativeTimeProps) {
  const isClient = useIsClient();
  const text = useRelativeTimeText(iso, isClient);

  if (!isClient) {
    return <span className={className} aria-hidden suppressHydrationWarning />;
  }

  const title = iso ? new Date(iso).toLocaleString() : undefined;

  return (
    <time dateTime={iso} title={title} className={className}>
      {text}
    </time>
  );
}
