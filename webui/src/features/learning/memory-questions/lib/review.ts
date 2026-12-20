// src/features/learning/memory-questions/lib/review.ts
/**
 * Pure review rules for the memory question bank (no I/O, safe to unit test).
 *
 * Leitner boxes: a correct answer moves a question up one box, so its next review
 * comes later. A miss sends it back to box 0 and it is due again straight away.
 * The due quiz picks at random from questions that are due, so the ones the
 * learner is about to forget come back first.
 *
 * Early practice: questions that are not due yet are only picked in early mode.
 * An early answer is recorded, but a correct one does not move the schedule, since
 * the question was not due and the answer is not an on-time pass.
 */
import type { QuizMode } from "../types";

/** Days until the next review, indexed by box. Box 0 is due immediately. */
export const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
export const MAX_BOX = BOX_INTERVAL_DAYS.length - 1;
/** How many recent answers each question keeps in its review log. */
export const REVIEW_LOG_LIMIT = 100;

const DAY_MS = 86_400_000;

export interface ReviewFields {
  box: number;
  dueAt: string;
  timesAsked: number;
  timesCorrect: number;
  lastAskedAt: string | null;
}

/** Returns the review fields after the learner answers one question on time. */
export function applyAnswer(state: ReviewFields, correct: boolean, now: Date): ReviewFields {
  const box = correct ? Math.min(state.box + 1, MAX_BOX) : 0;
  const dueAt = new Date(now.getTime() + BOX_INTERVAL_DAYS[box] * DAY_MS).toISOString();
  return {
    box,
    dueAt,
    timesAsked: state.timesAsked + 1,
    timesCorrect: state.timesCorrect + (correct ? 1 : 0),
    lastAskedAt: now.toISOString(),
  };
}

/**
 * Review fields after one answer. An early correct answer counts as asked and recalled,
 * but box and dueAt stay as they were. An early miss is a real miss, so it resets like an on-time miss.
 */
export function applyReview(state: ReviewFields, correct: boolean, now: Date, early: boolean): ReviewFields {
  if (!early || !correct) return applyAnswer(state, correct, now);
  return {
    ...state,
    timesAsked: state.timesAsked + 1,
    timesCorrect: state.timesCorrect + 1,
    lastAskedAt: now.toISOString(),
  };
}

export function isDue(item: { dueAt: string }, now: Date): boolean {
  return Date.parse(item.dueAt) <= now.getTime();
}

/** The earliest review time after `now`, or null when nothing is scheduled. */
export function earliestDueAt(items: readonly { dueAt: string }[], now: Date): string | null {
  let earliest: string | null = null;
  let earliestMs = Infinity;
  for (const item of items) {
    const ms = Date.parse(item.dueAt);
    if (ms > now.getTime() && ms < earliestMs) {
      earliestMs = ms;
      earliest = item.dueAt;
    }
  }
  return earliest;
}

export interface PickOptions {
  /** The question just asked. Avoided when another choice exists. */
  excludeId: string | null;
  /** Questions that must not come back in this run (early practice). */
  skipIds: readonly string[];
}

/**
 * Picks one question at random. Due mode uses only questions that are due. Early mode uses
 * only questions that are not due yet. Returns null when the mode has nothing to offer.
 * `random` is injectable so the choice can be tested.
 */
export function pickQuestion<T extends { id: string; dueAt: string }>(
  items: readonly T[],
  mode: QuizMode,
  now: Date,
  options: PickOptions,
  random: () => number = Math.random,
): T | null {
  const skip = new Set(options.skipIds);
  const eligible = items.filter((item) => !skip.has(item.id) && isDue(item, now) === (mode === "due"));
  if (eligible.length === 0) return null;
  const others = eligible.filter((item) => item.id !== options.excludeId);
  const pool = others.length > 0 ? others : eligible;
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return pool[index] ?? null;
}
