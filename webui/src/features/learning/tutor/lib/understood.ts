// src/features/learning/tutor/lib/understood.ts
/**
 * Pure helpers for the "I get it" mark on an Adaptive Tutor version.
 * They never call the model; they only change the saved version list.
 */
import type { TutorResponse } from "../types";

/** Returns a new list with the version at `index` marked understood. Other versions are unchanged. */
export function markUnderstood(versions: TutorResponse[], index: number, at: string): TutorResponse[] {
  if (index < 0 || index >= versions.length) return versions;
  return versions.map((version, i) => (i === index ? { ...version, understood_at: at } : version));
}

/** How many saved versions the student has marked as understood. */
export function countUnderstood(versions: TutorResponse[]): number {
  return versions.filter((version) => Boolean(version.understood_at)).length;
}
