// src/features/tools/counters/lib/quick-starts.ts
/** One-tap starting points for counters and countdowns, shown when the person has not made their own yet. */
import type { CounterPeriod } from "../types";

export interface CounterQuickStart {
  label: string;
  name: string;
  target: number;
  period: CounterPeriod;
}

export interface CountdownQuickStart {
  label: string;
  name: string;
  seconds: number;
}

export const COUNTER_QUICK_STARTS: readonly CounterQuickStart[] = [
  { label: "8 glasses of water a day", name: "Glasses of water", target: 8, period: "daily" },
  { label: "3 workouts a week", name: "Workouts", target: 3, period: "weekly" },
  { label: "100 push-ups in total", name: "Push-ups", target: 100, period: "none" },
];

export const COUNTDOWN_QUICK_STARTS: readonly CountdownQuickStart[] = [
  { label: "Focus, 25 min", name: "Focus", seconds: 25 * 60 },
  { label: "Break, 5 min", name: "Break", seconds: 5 * 60 },
  { label: "Tea, 3 min", name: "Tea", seconds: 3 * 60 },
];

function normalise(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Quick starts whose name is not already in use, so tapping one never adds a second item with
 * the same name. Names are compared ignoring case and surrounding spaces.
 */
export function unusedQuickStarts<T extends { name: string }>(starts: readonly T[], existingNames: readonly string[]): T[] {
  const taken = new Set(existingNames.map(normalise));
  return starts.filter((start) => !taken.has(normalise(start.name)));
}
