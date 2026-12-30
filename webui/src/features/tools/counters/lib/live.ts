// src/features/tools/counters/lib/live.ts
import type { Countdown, TimerState } from "../types";

export interface LiveTimer {
  countdown: Countdown;
  timer: TimerState;
}

/**
 * Countdowns that are running, paused, or finished, in the order they were added. Idle countdowns
 * are left out: they have not been started, so there is nothing to show above the Counter tab.
 */
export function liveTimers(countdowns: readonly Countdown[], timers: Record<string, TimerState>): LiveTimer[] {
  return countdowns.flatMap((countdown) => {
    const timer = timers[countdown.id];
    return timer && timer.status !== "idle" ? [{ countdown, timer }] : [];
  });
}
