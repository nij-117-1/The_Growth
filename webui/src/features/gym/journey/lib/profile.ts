// src/features/gym/journey/lib/profile.ts
/** What the person told the Goal Finder. Pure and client-safe. */
import { GYM_APPS, LIMITS } from "../../types";

export const MINUTES = [5, 10, 20] as const;
export type Minutes = (typeof MINUTES)[number];

/** The four areas, plus aims that cut across them. */
export const GOALS = [...GYM_APPS, "memory", "focus", "maths"] as const;
export type Goal = (typeof GOALS)[number];

export interface GymProfile {
  goals: Goal[];
  field: string;
  minutes: Minutes | null;
}

export const GOAL_LABELS: Record<Goal, string> = {
  create: "Having ideas",
  studio: "A craft or skill",
  think: "Clear thinking",
  feel: "Feelings and people",
  memory: "Memory",
  focus: "Focus",
  maths: "Maths",
};

export const FIELD_IDEAS = ["drawing", "music", "writing", "cooking", "teaching"];

/** Null means the person has never answered or skipped. */
export function normalizeProfile(value: unknown): GymProfile | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const goals = Array.isArray(raw.goals) ? raw.goals : [];
  return {
    goals: GOALS.filter((goal) => goals.includes(goal)),
    field: typeof raw.field === "string" ? raw.field.trim().slice(0, LIMITS.field) : "",
    minutes: MINUTES.find((minutes) => minutes === raw.minutes) ?? null,
  };
}
