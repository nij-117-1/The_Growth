// src/features/linguistic/sentence-of-the-day/lib/progress.ts
/**
 * Pure helpers for the "last 7 days" strip: which days have a sentence, and which days the
 * learner said one from memory. Dates are YYYY-MM-DD calendar days, handled in UTC so no
 * time zone can shift them.
 */
import type { SentenceResponse } from "../types";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export interface PracticeDay {
  date: string;
  /** A sentence was given on this day. */
  seen: boolean;
  /** A sentence was said from memory and marked on this day. */
  practised: boolean;
}

export interface PracticeWeek {
  /** Oldest first, ending on today. Empty when today is not a valid date. */
  days: PracticeDay[];
  practisedCount: number;
}

/** The last `count` calendar dates ending on `today`, oldest first. */
export function recentDates(today: string, count = 7): string[] {
  if (!DATE_PATTERN.test(today)) return [];
  const [year, month, day] = today.split("-").map(Number);
  const end = Date.UTC(year, month - 1, day);
  return Array.from({ length: count }, (_, index) =>
    new Date(end - (count - 1 - index) * DAY_MS).toISOString().slice(0, 10)
  );
}

/** Builds the week strip from the stored sentences. Entries outside the week are ignored. */
export function practiceWeek(
  history: Pick<SentenceResponse, "date" | "practised_on">[],
  today: string
): PracticeWeek {
  const seen = new Set(history.map((entry) => entry.date).filter(Boolean));
  const practised = new Set(history.map((entry) => entry.practised_on).filter(Boolean));
  const days = recentDates(today).map((date) => ({
    date,
    seen: seen.has(date),
    practised: practised.has(date),
  }));
  return { days, practisedCount: days.filter((day) => day.practised).length };
}
