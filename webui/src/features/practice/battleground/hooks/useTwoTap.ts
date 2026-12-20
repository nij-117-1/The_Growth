// src/features/practice/battleground/hooks/useTwoTap.ts
/**
 * Two-step confirm used for destructive actions: the first tap arms the action, the second tap
 * within CONFIRM_WINDOW_MS runs it. Same house pattern as DraftStatus.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const CONFIRM_WINDOW_MS = 4000;

export function useTwoTap() {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const arm = useCallback(() => {
    clearTimer();
    setArmed(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setArmed(false);
    }, CONFIRM_WINDOW_MS);
  }, [clearTimer]);

  const disarm = useCallback(() => {
    clearTimer();
    setArmed(false);
  }, [clearTimer]);

  return { armed, arm, disarm };
}
