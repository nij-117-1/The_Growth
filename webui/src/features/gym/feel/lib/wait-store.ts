/**
 * The parked wait lives in sessionStorage: this tab only, gone when the tab closes, never sent anywhere.
 * It survives a reload or a phone that locks and reloads the page, so the ten minutes are not lost.
 * Client-only: import it from client components.
 */
import type { WaitRecord } from "./wait";

export const WAIT_KEY = "feel-wait:v1";

const listeners = new Set<() => void>();

export function subscribeWait(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function readWaitRaw(): string | null {
  try {
    return sessionStorage.getItem(WAIT_KEY);
  } catch {
    return null;
  }
}

export function writeWait(record: WaitRecord | null): void {
  try {
    if (record) sessionStorage.setItem(WAIT_KEY, JSON.stringify(record));
    else sessionStorage.removeItem(WAIT_KEY);
  } catch {
    // Storage can be blocked. The wait still runs in this page; it just cannot be resumed after a reload.
  }
  for (const listener of listeners) listener();
}
