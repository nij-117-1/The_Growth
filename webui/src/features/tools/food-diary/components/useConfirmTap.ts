// src/features/tools/food-diary/components/useConfirmTap.ts
/** Two-tap confirm for destructive buttons: the first tap arms it, the second within the window runs it. */
"use client";

import { useEffect, useRef, useState } from "react";

export function useConfirmTap(onConfirm: () => void, windowMs = 4000) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const tap = () => {
    if (armed) {
      if (timer.current) clearTimeout(timer.current);
      setArmed(false);
      onConfirm();
      return;
    }
    setArmed(true);
    timer.current = setTimeout(() => setArmed(false), windowMs);
  };

  return { armed, tap };
}
