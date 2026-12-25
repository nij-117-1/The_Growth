// src/hooks/usePhoneViewport.ts
/**
 * Phone layout helpers for the full-height chat screens (below 768px).
 */
"use client";

import { useSyncExternalStore } from "react";

const PHONE_QUERY = "(max-width: 767.98px)";

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** True below 768px. False on the server, so use it only where a late switch is not visible. */
export function useIsPhone(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false
  );
}

/**
 * Ref callback that publishes `--chat-height`: the space from the element's top to the bottom of
 * the visible screen. `dvh` alone does not shrink when the iOS keyboard opens, and breadcrumbs
 * may sit above the element.
 */
export function chatHeightRef(element: HTMLElement | null): (() => void) | undefined {
  const viewport = window.visualViewport;
  if (!element || !viewport) return undefined;
  const apply = () => {
    const top = element.getBoundingClientRect().top + window.scrollY;
    // Multiplying by the scale keeps pinch zoom from shrinking the layout.
    const height = Math.round(viewport.height * viewport.scale - top);
    element.style.setProperty("--chat-height", `${height}px`);
  };
  apply();
  // Also re-measures when the element switches between its normal and full-height layout.
  const observer = new ResizeObserver(apply);
  observer.observe(element);
  viewport.addEventListener("resize", apply);
  return () => {
    observer.disconnect();
    viewport.removeEventListener("resize", apply);
  };
}
