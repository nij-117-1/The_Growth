// src/features/tools/counters/hooks/useCountdownClock.ts
"use client";

import { useEffect, useRef, useState } from "react";
import { syncTimer } from "../lib/timer";
import type { CounterStore } from "./useCounterStore";

const TICK_MS = 250;

/**
 * Ticks every running countdown and marks the ones that end. It lives on the page, not on a card,
 * so a countdown still finishes while the Counter tab is showing. Ringing is done app-wide by
 * GlobalAlerts. Returns the current time, or 0 before the first tick.
 */
export function useCountdownClock(store: CounterStore): number {
  const [now, setNow] = useState(0);
  const latest = useRef(store);
  useEffect(() => {
    latest.current = store;
  });

  const running = Object.values(store.timers).some((timer) => timer.status === "running");

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      const { countdowns, timers, setTimer } = latest.current;
      for (const countdown of countdowns) {
        const timer = timers[countdown.id];
        if (!timer) continue;
        const next = syncTimer(timer, current);
        if (next === timer) continue;
        setTimer(countdown.id, next);
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, [running]);

  return now;
}
