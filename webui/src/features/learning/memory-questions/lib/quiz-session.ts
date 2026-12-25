// src/features/learning/memory-questions/lib/quiz-session.ts
/**
 * Quiz counts for this browser tab, kept in sessionStorage so they survive a reload
 * but not a new tab. Browser-only: call these from event handlers or after an await,
 * never during render. Storage can be blocked (private mode), so every call degrades to zero.
 */

export interface QuizSessionCounts {
  knew: number;
  missed: number;
  skipped: number;
}

export const EMPTY_SESSION: QuizSessionCounts = { knew: 0, missed: 0, skipped: 0 };

/** Base key. Callers pass the active subject's version of it. */
export const QUIZ_SESSION_KEY = "memory-quiz-session";

function countOf(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0;
}

export function readQuizSession(key: string): QuizSessionCounts {
  if (typeof window === "undefined") return EMPTY_SESSION;
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return EMPTY_SESSION;
    const parsed = JSON.parse(raw) as Partial<Record<keyof QuizSessionCounts, unknown>>;
    return { knew: countOf(parsed.knew), missed: countOf(parsed.missed), skipped: countOf(parsed.skipped) };
  } catch {
    return EMPTY_SESSION;
  }
}

function writeQuizSession(key: string, counts: QuizSessionCounts): void {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(counts));
  } catch {
    // Storage is blocked or full. The counts still show for this page visit.
  }
}

/** Adds one to a count and returns the new totals. */
export function bumpQuizSession(key: string, kind: keyof QuizSessionCounts): QuizSessionCounts {
  const current = readQuizSession(key);
  const next = { ...current, [kind]: current[kind] + 1 };
  writeQuizSession(key, next);
  return next;
}

export function resetQuizSession(key: string): QuizSessionCounts {
  writeQuizSession(key, EMPTY_SESSION);
  return EMPTY_SESSION;
}
