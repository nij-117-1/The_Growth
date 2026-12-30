"use client";

import { useEffect } from "react";

/**
 * Keeps the screen on while `active` is true, so a phone does not sleep mid-workout.
 * Where the browser has no Wake Lock API, or refuses the request, this does nothing.
 * The lock is released when `active` becomes false, and asked for again when the tab comes back.
 */
export function useKeepAwake(active: boolean) {
  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let cancelled = false;

    const request = () => {
      navigator.wakeLock
        .request("screen")
        .then((lock) => {
          if (cancelled) void lock.release();
          else sentinel = lock;
        })
        .catch(() => {});
    };
    const onVisible = () => {
      // The browser drops the lock when the tab is hidden; ask again once it is shown.
      if (document.visibilityState === "visible" && (!sentinel || sentinel.released)) request();
    };

    request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void sentinel?.release().catch(() => {});
      sentinel = null;
    };
  }, [active]);
}
