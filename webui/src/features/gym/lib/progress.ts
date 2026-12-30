// src/features/gym/lib/progress.ts
/** Pure rules for progress on one exercise: the "try next" line carried into the next attempt, and counts. No I/O. */
import type { Attempt } from "../types";

const newestFirst = (list: Attempt[]) => [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

export interface NextFocus {
  text: string;
  savedAt: string;
}

/** The "try next" line from the newest feedback given on this same task. Null when there is none. */
export function focusForTask(attempts: Attempt[], task: string): NextFocus | null {
  const wanted = task.trim();
  for (const attempt of newestFirst(attempts)) {
    const text = attempt.feedback?.nextStep.trim() ?? "";
    if (text && attempt.prompt.trim() === wanted) return { text, savedAt: attempt.createdAt };
  }
  return null;
}

export interface ProgressSummary {
  saved: number;
  withFeedback: number;
}

export function progressSummary(attempts: Attempt[]): ProgressSummary {
  return {
    saved: attempts.length,
    withFeedback: attempts.filter((attempt) => attempt.feedback !== null).length,
  };
}

/**
 * True when the typed text is the text that was saved. A photo-only attempt is saved as "(photo)"
 * and has no typed text, so an empty box still counts as unchanged for it.
 */
export function isUnchangedSince(saved: Attempt, typed: string): boolean {
  const now = typed.trim();
  if (!now) return saved.response === "(photo)";
  return now === saved.response;
}
