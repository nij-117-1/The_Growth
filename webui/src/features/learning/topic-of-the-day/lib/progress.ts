// src/features/learning/topic-of-the-day/lib/progress.ts
/**
 * Pure helpers that turn the saved library into a short history: which of the last seven days
 * had a topic marked done, and the current run of studied days. A day counts as studied when a
 * topic dated that day is marked done. Dates are YYYY-MM-DD strings, so no time zone is involved.
 * Safe for client and server code (no server-only imports).
 */
import type { TopicLibrary } from "../types";

export const PROGRESS_WINDOW_DAYS = 7;

export interface ProgressDay {
  date: string;
  /** Short weekday name for the label, for example "Mon". */
  weekday: string;
  studied: boolean;
  isToday: boolean;
}

export interface StudyProgress {
  days: ProgressDay[];
  streak: number;
  studiedInWindow: number;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Adds days to a YYYY-MM-DD string and returns YYYY-MM-DD. Works in UTC, so it never shifts. */
export function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day) + days * DAY_MS);
  return shifted.toISOString().slice(0, 10);
}

function weekdayOf(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

/** The set of dates on which at least one topic was marked done. */
export function studiedDates(library: TopicLibrary): Set<string> {
  const dates = new Set<string>();
  for (const topic of library.topics) {
    if (topic.doneAt !== undefined && topic.date) dates.add(topic.date);
  }
  return dates;
}

/**
 * The last seven days ending on `today`, oldest first, and the streak. The streak counts back
 * from today. If today is not studied yet, it counts back from yesterday, so an unfinished day
 * does not reset a run the learner is still on.
 */
export function studyProgress(library: TopicLibrary, today: string): StudyProgress {
  const dates = studiedDates(library);
  const days: ProgressDay[] = [];
  for (let offset = PROGRESS_WINDOW_DAYS - 1; offset >= 0; offset -= 1) {
    const date = shiftDate(today, -offset);
    days.push({ date, weekday: weekdayOf(date), studied: dates.has(date), isToday: offset === 0 });
  }

  let cursor = dates.has(today) ? today : shiftDate(today, -1);
  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }

  return { days, streak, studiedInWindow: days.filter((day) => day.studied).length };
}

/** Topics newest study day first; within a day, the latest made first. Returns a new array. */
export function newestFirst<T extends { date: string; createdAt: number }>(topics: readonly T[]): T[] {
  return [...topics].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

/** Plain text for screen readers and the strip's summary line. */
export function streakLabel(streak: number): string {
  if (streak === 0) return "No studied days in a row yet";
  return streak === 1 ? "1 day in a row" : `${streak} days in a row`;
}
