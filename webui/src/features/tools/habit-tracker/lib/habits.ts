// src/features/tools/habit-tracker/lib/habits.ts
/** Pure habit rules: ticking days, streaks, completion rates, and reading stored data safely. */
import type { Completions, Habit, HabitData } from "../types";
import { addDays, dateKey, isDateKey, parseDateKey } from "./dates";

/** Per-user storage namespace (see user-data-store). */
export const HABIT_NAMESPACE = "tools-habit-tracker";
export const NAME_MAX = 80;
export const MAX_HABITS = 50;
const ID_MAX = 64;

/** Reads stored or submitted data, dropping anything malformed. Used on the server before every save. */
export function normalizeHabitData(raw: unknown): HabitData {
  const record = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};

  const habits: Habit[] = Array.isArray(record.habits)
    ? record.habits
        .flatMap((item): Habit[] => {
          if (typeof item !== "object" || item === null) return [];
          const candidate = item as Partial<Habit>;
          if (typeof candidate.id !== "string" || candidate.id.length === 0 || candidate.id.length > ID_MAX) return [];
          if (typeof candidate.name !== "string" || !candidate.name.trim()) return [];
          const createdAt =
            typeof candidate.createdAt === "string" && !Number.isNaN(Date.parse(candidate.createdAt))
              ? candidate.createdAt
              : new Date(0).toISOString();
          return [{ id: candidate.id, name: candidate.name.trim().slice(0, NAME_MAX), createdAt }];
        })
        .slice(0, MAX_HABITS)
    : [];

  const completions: Completions = {};
  if (typeof record.completions === "object" && record.completions !== null && !Array.isArray(record.completions)) {
    for (const [day, ids] of Object.entries(record.completions as Record<string, unknown>)) {
      if (isDateKey(day) && Array.isArray(ids)) {
        completions[day] = ids.filter((id): id is string => typeof id === "string" && id.length <= ID_MAX);
      }
    }
  }

  return { habits, completions };
}

export function isDone(completions: Completions, day: string, habitId: string): boolean {
  return (completions[day] ?? []).includes(habitId);
}

export function toggleCompletion(completions: Completions, day: string, habitId: string): Completions {
  const current = completions[day] ?? [];
  const next = current.includes(habitId) ? current.filter((id) => id !== habitId) : [...current, habitId];
  const updated = { ...completions, [day]: next };
  if (next.length === 0) delete updated[day];
  return updated;
}

/** Days in a row, ending today. If today is not ticked yet, the streak counts back from yesterday. */
export function currentStreak(completions: Completions, habitId: string, today: string): number {
  let day = parseDateKey(today);
  if (!isDone(completions, dateKey(day), habitId)) day = addDays(day, -1);
  let count = 0;
  while (isDone(completions, dateKey(day), habitId)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

/** The last `days` day keys, oldest first, ending with today. */
export function lastDays(today: string, days: number): string[] {
  const start = parseDateKey(today);
  return Array.from({ length: days }, (_, index) => dateKey(addDays(start, index - (days - 1))));
}

export function completionRate(completions: Completions, habitId: string, today: string, days: number): number {
  const done = lastDays(today, days).filter((day) => isDone(completions, day, habitId)).length;
  return Math.round((done / days) * 100);
}

export function removeHabit(data: HabitData, habitId: string): HabitData {
  const completions: Completions = {};
  for (const [day, ids] of Object.entries(data.completions)) {
    const next = ids.filter((id) => id !== habitId);
    if (next.length > 0) completions[day] = next;
  }
  return { habits: data.habits.filter((habit) => habit.id !== habitId), completions };
}
