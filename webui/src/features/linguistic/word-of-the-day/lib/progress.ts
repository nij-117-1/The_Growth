// src/features/linguistic/word-of-the-day/lib/progress.ts
/**
 * Pure helpers for the "last 7 days" strip: which days have a word, and how many.
 * Dates are YYYY-MM-DD calendar days, so all arithmetic runs in UTC to avoid time-zone drift.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_LENGTH = 7;

export interface WeekDay {
  /** YYYY-MM-DD */
  date: string;
  /** Short weekday name, e.g. "Mon". */
  weekday: string;
  /** Day of the month, for screen readers and the cell label. */
  dayOfMonth: number;
  learned: boolean;
  isToday: boolean;
}

export interface WeekProgress {
  /** Seven days, oldest first, ending on `today`. */
  days: WeekDay[];
  /** Days in the last seven that have at least one word. */
  daysLearned: number;
  /** Words in the whole list (all days, all languages). */
  totalWords: number;
}

const CALENDAR_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseCalendarDay(value: string): number | null {
  const match = CALENDAR_DAY.exec(value);
  if (!match) return null;
  const time = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(time) ? null : time;
}

function formatCalendarDay(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

/** Builds the seven-day view ending on `today`. Returns null when `today` is not a YYYY-MM-DD date. */
export function weekProgress(words: ReadonlyArray<{ date?: string }>, today: string): WeekProgress | null {
  const end = parseCalendarDay(today);
  if (end === null) return null;

  const learnedDates = new Set(
    words.map((word) => word.date).filter((date): date is string => typeof date === "string"),
  );

  const days: WeekDay[] = [];
  for (let offset = WEEK_LENGTH - 1; offset >= 0; offset -= 1) {
    const time = end - offset * DAY_MS;
    const date = formatCalendarDay(time);
    days.push({
      date,
      weekday: new Date(time).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
      dayOfMonth: new Date(time).getUTCDate(),
      learned: learnedDates.has(date),
      isToday: offset === 0,
    });
  }

  return {
    days,
    daysLearned: days.filter((day) => day.learned).length,
    totalWords: words.length,
  };
}
