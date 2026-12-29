// src/features/tools/reminders/lib/alerts.ts
/** What the app-wide alerts share with the Reminders and Counters pages, and across tabs. */

const CHANGED = "tools-alerts-changed";
const FIRED_KEY = "tools-alerts-fired-v1";
const KEEP_MS = 8 * 24 * 60 * 60_000;

/** Call after reminders or countdowns are saved, so every open tab reloads them. */
export function announceAlertsChanged(): void {
  window.dispatchEvent(new Event(CHANGED));
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(CHANGED);
  channel.postMessage(null);
  channel.close();
}

export function onAlertsChanged(listener: () => void): () => void {
  window.addEventListener(CHANGED, listener);
  const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANGED);
  channel?.addEventListener("message", listener);
  return () => {
    window.removeEventListener(CHANGED, listener);
    channel?.close();
  };
}

/** Newest time already alerted per reminder or countdown, shared by all tabs. */
export function readFired(): Record<string, number> {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(FIRED_KEY) ?? "{}");
    return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, number>) : {};
  } catch {
    return {};
  }
}

/**
 * Runs `alert` only if no tab has alerted `key` for time `at` or later. The Web Lock makes the
 * check and the write one step across tabs (it needs https or localhost).
 */
export async function claimAlert(key: string, at: number, alert: (previous: number) => void): Promise<void> {
  const claim = () => {
    const fired = readFired();
    const previous = fired[key] ?? 0;
    if (previous >= at) return;
    const kept = Object.entries(fired).filter(([, time]) => time > at - KEEP_MS);
    try {
      window.localStorage.setItem(FIRED_KEY, JSON.stringify({ ...Object.fromEntries(kept), [key]: at }));
    } catch {
      // Storage disabled: this tab still alerts.
    }
    alert(previous);
  };
  if (navigator.locks) await navigator.locks.request(FIRED_KEY, claim);
  else claim();
}
