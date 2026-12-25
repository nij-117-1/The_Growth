// src/features/gym/journey/lib/pick.ts
/** Pure, deterministic choice of today's exercise. No clock reads and no randomness. */
import { daysBetween } from "../../../tools/tasks/lib/dates";
import type { Exercise, GymApp } from "../../types";
import type { Goal } from "./profile";

/** `craft` is the studio an item belongs to, so the typed field can favour it. */
export type Candidate = Pick<Exercise, "id" | "app" | "minutes"> & { craft?: string | null; topic?: Goal };

export interface PastPractice {
  exerciseId: string;
  app: GymApp;
  /** YYYY-MM-DD */
  day: string;
}

export interface PickContext {
  today: string;
  goals: readonly Goal[];
  /** Null means the usual 10 minutes. */
  minutes: number | null;
  history: readonly PastPractice[];
  /** Studio matching the field the person typed. */
  craft?: string | null;
}

export const DEFAULT_MINUTES = 10;

/** Small stable number, so equal choices change from day to day. */
function hash(text: string): number {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  return value >>> 0;
}

function score(exercise: Candidate, { today, goals, minutes, history, craft }: PickContext): number {
  const budget = minutes ?? DEFAULT_MINUTES;
  // Only earlier days shape the order, so today's choice does not jump around.
  const earlier = history.filter((item) => item.day < today);
  const daysSince = (match: (item: PastPractice) => boolean) =>
    Math.min(30, ...earlier.filter(match).map((item) => daysBetween(item.day, today)));
  const sinceExercise = daysSince((item) => item.exerciseId === exercise.id);
  const sinceApp = daysSince((item) => item.app === exercise.app);

  let total = goals.includes(exercise.app) || (exercise.topic && goals.includes(exercise.topic)) ? 100 : 0;
  total += craft && exercise.craft === craft ? 60 : 0;
  total += exercise.minutes <= budget ? 40 : -40 - (exercise.minutes - budget);
  total += Math.min(sinceExercise, 15) * 2 - (sinceExercise <= 2 ? 20 : 0);
  total += Math.min(sinceApp, 7) * 3;
  total += hash(`${today}:${exercise.id}`) % 10;
  if (history.some((item) => item.day === today && item.exerciseId === exercise.id)) total -= 500;
  return total;
}

/**
 * Every exercise, best first. The first is today's; "show another" walks down the list.
 * An app already listed is nudged down, so the next one tends to be something different.
 */
export function rankExercises<T extends Candidate>(exercises: readonly T[], context: PickContext): T[] {
  const left = exercises.map((exercise) => ({ exercise, score: score(exercise, context) }));
  const used = new Map<GymApp, number>();
  const ranked: T[] = [];
  const value = (item: (typeof left)[number]) => item.score - 25 * (used.get(item.exercise.app) ?? 0);
  while (left.length > 0) {
    let best = 0;
    for (let i = 1; i < left.length; i++) {
      const difference = value(left[i]) - value(left[best]);
      if (difference > 0 || (difference === 0 && left[i].exercise.id < left[best].exercise.id)) best = i;
    }
    const [{ exercise }] = left.splice(best, 1);
    used.set(exercise.app, (used.get(exercise.app) ?? 0) + 1);
    ranked.push(exercise);
  }
  return ranked;
}
