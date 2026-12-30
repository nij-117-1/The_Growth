// src/features/learning/one-percent/lib/practice.ts
/**
 * Pure logic for the daily practice check-in. Days are "YYYY-MM-DD" strings in the learner's
 * own time zone. No clock here (callers pass `today`), so it can be tested in plain Node.
 */
import { MAX_PRACTICE_DAYS } from "../types";

const DAY_MS = 86_400_000;

export function shiftDay(day: string, by: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10);
}

/** Today in the browser's time zone. */
export function localDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** True when `day` is a real date within a day of the server's UTC date (any time zone). */
export function isPlausibleToday(day: string, serverNow: Date): boolean {
  if (Number.isNaN(Date.parse(`${day}T00:00:00Z`)) || shiftDay(day, 0) !== day) return false;
  const utc = serverNow.toISOString().slice(0, 10);
  return day >= shiftDay(utc, -1) && day <= shiftDay(utc, 1);
}

/** Adds or removes one day. Sorted, without duplicates, newest MAX_PRACTICE_DAYS kept. */
export function setPracticeDay(days: readonly string[], day: string, done: boolean): string[] {
  const set = new Set(days);
  if (done) set.add(day);
  else set.delete(day);
  return [...set].sort().slice(-MAX_PRACTICE_DAYS);
}

/** The 7 days ending today, oldest first, and whether each was practised. */
export function lastSevenDays(days: readonly string[], today: string): { day: string; done: boolean }[] {
  const set = new Set(days);
  return Array.from({ length: 7 }, (_, index) => {
    const day = shiftDay(today, index - 6);
    return { day, done: set.has(day) };
  });
}

/** How many of the 7 days ending today were practised. */
export function daysInLastWeek(days: readonly string[], today: string): number {
  const from = shiftDay(today, -6);
  return new Set(days.filter((day) => day >= from && day <= today)).size;
}
