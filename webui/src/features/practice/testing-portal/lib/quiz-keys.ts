// src/features/practice/testing-portal/lib/quiz-keys.ts
/**
 * Keyboard shortcuts for the one-by-one MCQ view. Pure, so the mapping can be tested without a DOM.
 */

export type OptionKey = "A" | "B" | "C" | "D";

/** A, B, C or D (either case) picks that option. Anything else picks nothing. */
export function optionForKey(key: string): OptionKey | null {
  const upper = key.toUpperCase();
  return upper === "A" || upper === "B" || upper === "C" || upper === "D" ? upper : null;
}

/** Left arrow moves back one (-1), right arrow forward one (+1). Anything else moves nowhere (0). */
export function stepForKey(key: string): -1 | 0 | 1 {
  if (key === "ArrowLeft") return -1;
  if (key === "ArrowRight") return 1;
  return 0;
}

/** Keeps an index inside a list of `total` items. An empty list stays at 0. */
export function clampIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(Math.max(index, 0), total - 1);
}
