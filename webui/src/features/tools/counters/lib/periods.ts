// src/features/tools/counters/lib/periods.ts
/**
 * Period targets for counters. A daily, weekly or monthly counter resets when a new period
 * starts, and each period that reached the target is recorded. The streak is the run of
 * recorded periods. Dates use the local calendar, like the rest of the app.
 */
import type { Counter, CounterPeriod } from "../types";

export type RepeatingPeriod = Exclude<CounterPeriod, "none">;

export const PERIODS: CounterPeriod[] = ["none", "daily", "weekly", "monthly"];

export const PERIOD_LABELS: Record<CounterPeriod, string> = {
  none: "No period",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

/** Words used in the streak text, for example "3 days in a row". */
export const PERIOD_UNITS: Record<RepeatingPeriod, { one: string; many: string }> = {
  daily: { one: "day", many: "days" },
  weekly: { one: "week", many: "weeks" },
  monthly: { one: "month", many: "months" },
};

/** The current period in a sentence, for example "Goal reached today". */
export const PERIOD_NOW: Record<RepeatingPeriod, string> = {
  daily: "today",
  weekly: "this week",
  monthly: "this month",
};

/** Keeps the history bounded: about a year of daily periods. */
export const MAX_MET = 400;

/** A period key: YYYY-MM-DD, the day, the Monday of the week, or the first of the month. */
export const KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function keyFromDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function dateFromKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** The key of the period that contains `date`. */
export function periodKeyFor(date: Date, period: RepeatingPeriod): string {
  if (period === "monthly") return keyFromDate(new Date(date.getFullYear(), date.getMonth(), 1));
  if (period === "daily") return keyFromDate(date);
  const sinceMonday = (date.getDay() + 6) % 7;
  return keyFromDate(new Date(date.getFullYear(), date.getMonth(), date.getDate() - sinceMonday));
}

/** The key of the period just before `key`. */
export function previousPeriodKey(key: string, period: RepeatingPeriod): string {
  const start = dateFromKey(key);
  if (period === "monthly") return keyFromDate(new Date(start.getFullYear(), start.getMonth() - 1, 1));
  const days = period === "daily" ? 1 : 7;
  return keyFromDate(new Date(start.getFullYear(), start.getMonth(), start.getDate() - days));
}

/** The count to show now. An old period's count no longer applies, so it shows as 0. */
export function displayCount(counter: Counter, now: Date): number {
  if (counter.period === "none") return counter.count;
  return counter.periodKey === periodKeyFor(now, counter.period) ? counter.count : 0;
}

/**
 * Moves a counter into the current period. The old period's count is recorded if it reached
 * the target. Returns the same object when nothing changed.
 */
export function settleCounter(counter: Counter, now: Date): Counter {
  if (counter.period === "none") return counter;
  const current = periodKeyFor(now, counter.period);
  if (counter.periodKey === current) return counter;
  if (counter.periodKey === null) return { ...counter, periodKey: current, count: 0 };

  const reached = counter.count >= counter.target && !counter.met.includes(counter.periodKey);
  const met = reached ? [...counter.met, counter.periodKey].slice(-MAX_MET) : counter.met;
  return { ...counter, periodKey: current, count: 0, met };
}

export function settleCounters<T extends { counters: Counter[] }>(data: T, now: Date): T {
  let changed = false;
  const counters = data.counters.map((counter) => {
    const next = settleCounter(counter, now);
    if (next !== counter) changed = true;
    return next;
  });
  return changed ? { ...data, counters } : data;
}

export interface StreakInfo {
  current: number;
  best: number;
}

/**
 * Current streak: consecutive periods that reached the target. The current period is
 * counted once it reaches the target. Until then the streak continues from the period before,
 * so an unfinished day does not break it.
 */
export function streakOf(counter: Counter, now: Date): StreakInfo {
  if (counter.period === "none") return { current: 0, best: 0 };
  const period = counter.period;
  const current = periodKeyFor(now, period);

  const met = new Set(counter.met);
  // An old period that was not settled yet still counts if it reached the target.
  if (counter.periodKey && counter.periodKey !== current && counter.count >= counter.target) met.add(counter.periodKey);

  const reachedNow = displayCount(counter, now) >= counter.target;
  let run = 0;
  let key = previousPeriodKey(current, period);
  while (met.has(key)) {
    run += 1;
    key = previousPeriodKey(key, period);
  }
  const currentRun = run + (reachedNow ? 1 : 0);

  const sorted = [...met].sort();
  let best = 0;
  let length = 0;
  let previous: string | null = null;
  for (const item of sorted) {
    length = previous !== null && previousPeriodKey(item, period) === previous ? length + 1 : 1;
    best = Math.max(best, length);
    previous = item;
  }

  return { current: currentRun, best: Math.max(best, currentRun) };
}
