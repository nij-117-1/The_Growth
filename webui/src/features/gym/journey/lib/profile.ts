// src/features/gym/journey/lib/profile.ts
/** What the person told the Goal Finder. Pure and client-safe. */
import { GYM_APPS, LIMITS, type GymApp } from "../../types";

export const MINUTES = [5, 10, 20] as const;
export type Minutes = (typeof MINUTES)[number];

export interface GymProfile {
  goals: GymApp[];
  field: string;
  minutes: Minutes | null;
}

export const GOAL_LABELS: Record<GymApp, string> = {
  create: "Having ideas",
  studio: "A craft or skill",
  think: "Clear thinking",
  feel: "Feelings and people",
};

export const FIELD_IDEAS = ["drawing", "music", "writing", "cooking", "teaching"];

/** Null means the person has never answered or skipped. */
export function normalizeProfile(value: unknown): GymProfile | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const goals = Array.isArray(raw.goals) ? raw.goals : [];
  return {
    goals: GYM_APPS.filter((app) => goals.includes(app)),
    field: typeof raw.field === "string" ? raw.field.trim().slice(0, LIMITS.field) : "",
    minutes: MINUTES.find((minutes) => minutes === raw.minutes) ?? null,
  };
}
