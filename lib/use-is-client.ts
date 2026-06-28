import { useSyncExternalStore } from "react";

/** True after hydration — avoids SSR/client-only UI mismatches without an effect. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
