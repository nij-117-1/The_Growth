/**
 * Gives a sheet, dialog, or panel its own browser history entry, so the back button closes it.
 */
"use client";

import { useCallback, useEffect, useRef } from "react";

/**
 * Call `enter` when the layer opens and `leave` instead of closing it directly.
 *
 * Args:
 *   close: Hides the layer. Runs on browser back and on `leave`.
 *
 * Returns:
 *   `enter`, `leave` (optionally followed by an action, which runs once the entry is gone), and
 *   `isOpen`, so a navigation away can replace the entry instead of stacking on it.
 */
export function useBackLayer(close: () => void) {
  const closeRef = useRef(close);
  const remove = useRef<(() => void) | null>(null);
  const after = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => () => remove.current?.(), []);

  const enter = useCallback(() => {
    if (remove.current) return;
    window.history.pushState(null, "");
    const onPop = () => {
      remove.current?.();
      closeRef.current();
      const next = after.current;
      after.current = undefined;
      // Let the router finish restoring the entry before doing anything else.
      if (next) setTimeout(next, 0);
    };
    window.addEventListener("popstate", onPop);
    remove.current = () => {
      window.removeEventListener("popstate", onPop);
      remove.current = null;
    };
  }, []);

  const leave = useCallback((then?: () => void) => {
    if (remove.current) {
      after.current = then;
      window.history.back();
      return;
    }
    closeRef.current();
    then?.();
  }, []);

  const isOpen = useCallback(() => remove.current !== null, []);

  return { enter, leave, isOpen };
}
