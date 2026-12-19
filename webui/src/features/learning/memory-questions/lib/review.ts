// src/features/learning/memory-questions/lib/review.ts
/**
 * Pure review rules for the memory question bank (no I/O, safe to unit test).
 *
 * Leitner boxes: a correct answer moves a question up one box, so its next review
 * comes later. A miss sends it back to box 0 and it is due again straight away.
 * The quiz picks at random from the questions that are due, so the ones the
 * learner is about to forget come back first.
 */

/** Days until the next review, indexed by box. Box 0 is due immediately. */
export const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
export const MAX_BOX = BOX_INTERVAL_DAYS.length - 1;

const DAY_MS = 86_400_000;

export interface ReviewFields {
  box: number;
  dueAt: string;
  timesAsked: number;
  timesCorrect: number;
  lastAskedAt: string | null;
}

/** Returns the review fields after the learner answers one question. */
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

export function isDue(item: { dueAt: string }, now: Date): boolean {
  return Date.parse(item.dueAt) <= now.getTime();
}

/**
 * Picks the next question at random. Prefers due questions. If none are due, it
 * picks from the rest. It avoids repeating `excludeId` when another choice exists.
 * `random` is injectable so the choice can be tested.
 */
export function pickNextQuestion<T extends { id: string; dueAt: string }>(
  items: readonly T[],
  now: Date,
  excludeId: string | null = null,
  random: () => number = Math.random,
): T | null {
  if (items.length === 0) return null;
  const others = items.filter((item) => item.id !== excludeId);
  const pool0 = others.length > 0 ? others : items;
  const due = pool0.filter((item) => isDue(item, now));
  const pool = due.length > 0 ? due : pool0;
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return pool[index] ?? null;
}
