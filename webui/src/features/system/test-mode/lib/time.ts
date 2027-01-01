/**
 * Time limits for tests. Pure: no I/O. The clock that counts is the server's start time; the
 * browser only shows what is left. Practice has no timer. Per-question values are first guesses
 * (GAME_RULES.md, "Test mode").
 */
import type { Difficulty } from "../../../activity-log/types";

/** Seconds per question: Easy 45, Normal 60, Hard 90, Expert 120. */
export const PER_QUESTION_SECONDS: Record<Difficulty, number> = { 1: 45, 2: 60, 3: 90, 4: 120 };

export const EXTRA_TIME_OPTIONS = [0, 25, 50, 100] as const;
export type ExtraTime = (typeof EXTRA_TIME_OPTIONS)[number];

/** A submit this many seconds after the limit is still counted, but as late. */
export const GRACE_SECONDS = 30;
/** One calm notice when this much time is left. */
export const WARNING_SECONDS = 60;

export function timeLimitSeconds(difficulty: Difficulty, count: number, extraPercent: ExtraTime): number {
  return Math.round(PER_QUESTION_SECONDS[difficulty] * count * (1 + extraPercent / 100));
}

export function deadlineMs(startedAtMs: number, limitSeconds: number): number {
  return startedAtMs + limitSeconds * 1000;
}

/** Whole seconds left, never negative. */
export function secondsLeft(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

/** True when a submit came after the limit and its grace. Such a test is recorded with no XP and no stage move. */
export function isLate(submittedAt: number, deadline: number): boolean {
  return submittedAt > deadline + GRACE_SECONDS * 1000;
}

/** "m:ss", for example 1:05 or 0:09. */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
