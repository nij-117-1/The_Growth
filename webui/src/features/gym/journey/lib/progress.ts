// src/features/gym/journey/lib/progress.ts
/** Pure progress rules. No scores and no streaks. */
import { addDays, dateKey, parseDateKey } from "../../../tools/tasks/lib/dates";
import { GYM_APPS, type Attempt, type GymApp } from "../../types";

/** An attempt with its calendar day, worked out on the server. */
export type WorkItem = Attempt & { day: string; title: string };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** "5 Jan 2026". Same text on server and browser. */
export function formatDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return `${date} ${MONTHS[month - 1]} ${year}`;
}

/** Monday to Sunday of the week holding `today`. */
export function weekDays(today: string): string[] {
  const date = parseDateKey(today);
  const monday = addDays(date, -((date.getDay() + 6) % 7));
  return WEEKDAYS.map((_, index) => dateKey(addDays(monday, index)));
}

export function daysPractised(history: readonly { day: string }[], days: readonly string[]): number {
  const done = new Set(history.map((item) => item.day));
  return days.filter((day) => done.has(day)).length;
}

export function countByApp(history: readonly { app: GymApp }[]): Record<GymApp, number> {
  const counts = Object.fromEntries(GYM_APPS.map((app) => [app, 0])) as Record<GymApp, number>;
  for (const item of history) counts[item.app] += 1;
  return counts;
}

/** For each exercise done at least twice: the earliest and latest attempt, most recent first. */
export function beforeAndAfter<T extends { exerciseId: string; createdAt: string }>(attempts: readonly T[]) {
  const byExercise = new Map<string, T[]>();
  for (const attempt of attempts) byExercise.set(attempt.exerciseId, [...(byExercise.get(attempt.exerciseId) ?? []), attempt]);
  return [...byExercise.values()]
    .filter((list) => list.length > 1)
    .map((list) => {
      const sorted = [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      return { first: sorted[0], latest: sorted[sorted.length - 1] };
    })
    .sort((a, b) => b.latest.createdAt.localeCompare(a.latest.createdAt));
}
