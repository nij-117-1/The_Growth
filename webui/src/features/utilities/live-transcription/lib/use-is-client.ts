// src/features/utilities/live-transcription/lib/use-is-client.ts
/**
 * Returns false during server rendering and during hydration, then true. Use it before printing a
 * local time, so the server HTML and the first browser render match (no hydration mismatch).
 */
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export function useIsClient(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
