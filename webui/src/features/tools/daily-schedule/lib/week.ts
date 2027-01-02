// src/features/tools/daily-schedule/lib/week.ts
/**
 * The Week view's numbers: the last seven days for each task, each day marked done, missed, still
 * open, not due, or not yet tracked, plus a one-line summary and the tasks that are falling behind.
 * Judging rules come from metrics.ts (the current unfinished day or week never counts against a task).
 * Pure and client-safe.
 */
import type { Habit, HabitData } from "../types";
import { addDays, dateKey, dayRange, parseDateKey } from "./dates";
import { isDone, isScheduled } from "./habits";
import { currentStreak, habitPeriods, habitStartKey } from "./metrics";

export const WEEK_DAYS = 7;
/** A task whose week is under this share goes in "Fix these". */
export const BEHIND_BELOW = 60;
const BEHIND_LIMIT = 3;

/**
 * done: ticked or at target. missed: a due day in the past that was not done.
 * pending: due today and not done yet. open: a weekly task's day (any day can count).
 * off: a day the task is not due. before: the task did not exist yet.
 */
export type CellState = "done" | "missed" | "pending" | "open" | "off" | "before";

export interface WeekCell {
  day: string;
  state: CellState;
}

export interface WeekRow {
  habit: Habit;
  cells: WeekCell[];
  /** Periods met and periods judged in the window (days for daily tasks, weeks for weekly ones). */
  met: number;
  total: number;
  /** Percent of judged periods met, or null when nothing is judged yet. */
  rate: number | null;
  streak: number;
}

export interface WeekSummary {
  /** Average of the judged tasks' rates. Each task counts equally. Null when nothing is judged yet. */
  percent: number | null;
  /** The lowest-rate tasks below BEHIND_BELOW, worst first. */
  behind: WeekRow[];
}

function windowStart(today: string, days: number): string {
  return dateKey(addDays(parseDateKey(today), -(days - 1)));
}

/** The days in the window, oldest first, ending on today. */
export function weekDays(today: string, days = WEEK_DAYS): string[] {
  return dayRange(windowStart(today, days), today);
}

export function weekCells(data: HabitData, habit: Habit, today: string, days = WEEK_DAYS): WeekCell[] {
  const firstDay = habitStartKey(data, habit, today);
  return weekDays(today, days).map((day) => {
    let state: CellState;
    if (day < firstDay) state = "before";
    else if (isDone(data, habit, day)) state = "done";
    else if (habit.frequency === "perWeek") state = "open";
    else if (!isScheduled(habit, day)) state = "off";
    else if (day === today) state = "pending";
    else state = "missed";
    return { day, state };
  });
}

export function weekRow(data: HabitData, habit: Habit, today: string, days = WEEK_DAYS): WeekRow {
  const start = windowStart(today, days);
  const first = habitStartKey(data, habit, today);
  const periods = habitPeriods(data, habit, start > first ? start : first, today, today);
  const met = periods.filter((period) => period.met).length;
  return {
    habit,
    cells: weekCells(data, habit, today, days),
    met,
    total: periods.length,
    rate: periods.length === 0 ? null : Math.round((met / periods.length) * 100),
    streak: currentStreak(data, habit, today),
  };
}

export function weekSummary(rows: WeekRow[]): WeekSummary {
  const judged = rows.filter((row) => row.rate !== null);
  const percent =
    judged.length === 0 ? null : Math.round(judged.reduce((sum, row) => sum + (row.rate ?? 0), 0) / judged.length);
  const behind = judged
    .filter((row) => (row.rate ?? 100) < BEHIND_BELOW)
    .sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0))
    .slice(0, BEHIND_LIMIT);
  return { percent, behind };
}
