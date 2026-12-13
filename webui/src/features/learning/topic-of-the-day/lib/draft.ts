// src/features/learning/topic-of-the-day/lib/draft.ts
/** Reads a browser draft back safely: each field is kept only when its type matches the default. */
import type { TopicOfTheDayFormValues } from "../types";
import { isRecord } from "./text";

export function mergeSavedForm<T extends object>(defaults: T, saved: unknown): T {
  if (!isRecord(saved)) return defaults;
  const merged = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof T & string)[]) {
    const value = saved[key];
    if (typeof value === typeof defaults[key]) merged[key] = value as T[typeof key];
  }
  return merged;
}

export function normalizeTopicForm(raw: unknown, defaults: TopicOfTheDayFormValues): TopicOfTheDayFormValues {
  return mergeSavedForm(defaults, raw);
}
