// src/features/practice/practice-log/lib/week.ts
/** Pure helpers for the "This week" strip and the save confirmation. No clock reads: `today` is passed in. */
import { addDays, weekStartOf } from "./dates";

export interface WeekDay {
  /** "YYYY-MM-DD". */
  day: string;
  /** Minutes practised that day (0 when none). */
  minutes: number;
  isToday: boolean;
  /** After today, so nothing can have been logged yet. */
  isFuture: boolean;
}

/** The seven days of the week containing `today`, Monday first. */
export function weekDays(sessions: readonly { date: string; minutes: number }[], today: string): WeekDay[] {
  const start = weekStartOf(today);
  const totals = new Map<string, number>();
  for (const s of sessions) totals.set(s.date, (totals.get(s.date) ?? 0) + s.minutes);
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(start, i);
    return { day, minutes: totals.get(day) ?? 0, isToday: day === today, isFuture: day > today };
  });
}

/** The status line shown after a save, for example "Saved 25 min. This week: 70 of 180 min." */
export function savedNoteText(minutes: number, weekMinutes: number, weeklyTarget: number | null): string {
  const goal = weeklyTarget ? ` of ${weeklyTarget}` : "";
  return `Saved ${minutes} min. This week: ${weekMinutes}${goal} min.`;
}
