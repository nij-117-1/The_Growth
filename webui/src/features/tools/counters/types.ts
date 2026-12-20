// src/features/tools/counters/types.ts

/** none: one running total. daily, weekly, monthly: a target for each period, with a streak. */
export type CounterPeriod = "none" | "daily" | "weekly" | "monthly";

export interface Counter {
  id: string;
  name: string;
  /** Goal for the whole counter (none), or for each period (daily, weekly, monthly). */
  target: number;
  /** For none: the running total. For a period: the count in the period named by periodKey. */
  count: number;
  createdAt: string;
  period: CounterPeriod;
  /** Key of the period `count` belongs to (see periods.ts). null when period is none. */
  periodKey: string | null;
  /** Keys of past periods that reached the target, oldest first. */
  met: string[];
}

export interface Countdown {
  id: string;
  name: string;
  durationSec: number;
  createdAt: string;
}

export type CounterTab = "counter" | "countdown";

export type TimerStatus = "idle" | "running" | "paused" | "done";

export interface TimerState {
  status: TimerStatus;
  /** Time left when paused, idle, or done. Ignored while running. */
  remainingMs: number;
  /** Epoch ms when the running timer reaches zero. */
  endsAt: number | null;
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
