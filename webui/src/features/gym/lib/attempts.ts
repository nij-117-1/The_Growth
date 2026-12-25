// src/features/gym/lib/attempts.ts
/** Pure rules for saved attempts. No I/O. */
import { GYM_APPS, LIMITS, type Attempt, type CoachFeedback, type GymApp } from "../types";

const text = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");

export function normalizeFeedback(value: unknown): CoachFeedback | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const feedback = {
    strength: text(raw.strength, LIMITS.feedback),
    improve: text(raw.improve, LIMITS.feedback),
    nextStep: text(raw.nextStep, LIMITS.feedback),
    example: text(raw.example, LIMITS.feedback),
  };
  return Object.values(feedback).some(Boolean) ? feedback : null;
}

/** Keeps well-formed attempts, newest first, capped. */
export function normalizeAttempts(value: unknown): Attempt[] {
  if (!Array.isArray(value)) return [];
  const attempts: Attempt[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    if (typeof raw.id !== "string" || typeof raw.exerciseId !== "string") continue;
    if (!GYM_APPS.includes(raw.app as GymApp) || typeof raw.createdAt !== "string") continue;
    attempts.push({
      id: raw.id,
      exerciseId: raw.exerciseId,
      app: raw.app as GymApp,
      field: text(raw.field, LIMITS.field),
      prompt: text(raw.prompt, LIMITS.prompt),
      response: text(raw.response, LIMITS.response),
      feedback: normalizeFeedback(raw.feedback),
      createdAt: raw.createdAt,
      updatedAt: text(raw.updatedAt, 40) || raw.createdAt,
    });
  }
  return attempts.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, LIMITS.attempts);
}
