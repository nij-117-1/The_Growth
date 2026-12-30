/** Pure helpers for the last-7-days strip on Task of the Day. No server imports. */
import { addDays, dayNumber, isValidDay } from "../../practice-log/lib/dates";
import type { DailyTask } from "../types";

export type DayStatus = "done" | "skipped" | "open" | "none";

export interface WeekDay {
  /** "YYYY-MM-DD" */
  date: string;
  /** Three-letter English weekday, e.g. "Mon". */
  weekday: string;
  status: DayStatus;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
// Higher wins when a day has more than one task: a done task beats one still open, which beats a skip.
const RANK: Record<DayStatus, number> = { none: 0, skipped: 1, open: 2, done: 3 };

/** Sunday is index 0. 1970-01-01 was a Thursday, which is index 4. */
export function weekdayName(day: string): string {
  const n = dayNumber(day);
  if (n === null) throw new Error(`Invalid day: ${day}`);
  return WEEKDAYS[(((n + 4) % 7) + 7) % 7]!;
}

/** Seven days ending today, oldest first. Days with no task in the history show "none". */
export function lastSevenDays(history: readonly DailyTask[], today: string): WeekDay[] {
  if (!isValidDay(today)) return [];
  const status = new Map<string, DayStatus>();
  for (const task of history) {
    if (!isValidDay(task.date)) continue;
    const previous = status.get(task.date) ?? "none";
    if (RANK[task.status] > RANK[previous]) status.set(task.date, task.status);
  }
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, weekday: weekdayName(date), status: status.get(date) ?? "none" };
  });
}

export function doneCount(days: readonly WeekDay[]): number {
  return days.filter((d) => d.status === "done").length;
}
