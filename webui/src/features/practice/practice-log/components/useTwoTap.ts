// src/features/practice/practice-log/components/useTwoTap.ts
/** Two-tap confirm, same house pattern as DraftStatus: the first tap arms, the second (within 4 s) runs. */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const CONFIRM_WINDOW_MS = 4000;

export function useTwoTap() {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => clear, [clear]);

  const arm = useCallback(() => {
    clear();
    setArmed(true);
    timer.current = setTimeout(() => {
      timer.current = null;
      setArmed(false);
    }, CONFIRM_WINDOW_MS);
  }, [clear]);

  const disarm = useCallback(() => {
    clear();
    setArmed(false);
  }, [clear]);

  return { armed, arm, disarm };
}
