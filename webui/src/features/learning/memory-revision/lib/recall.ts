// src/features/learning/memory-revision/lib/recall.ts
/**
 * Compares what the learner typed from memory with a set's hooks. Pure (no React, no I/O), so it
 * runs in plain Node. This is a rough word check, not a score: an item counts as covered when each
 * of its main words appears in the typed text. The result only pre-ticks the "Missed" list; the
 * learner still decides what goes to the question bank. Nothing here is saved or sent anywhere.
 */

const STOP_WORDS = new Set(["a", "an", "and", "at", "by", "for", "from", "in", "is", "it", "of", "on", "or", "the", "to", "with"]);

/**
 * Main words of a text: lower case, accents removed, stop words dropped. A trailing "s" is removed
 * from longer words so that "planets" and "planet" match. Both sides use the same rule.
 */
export function recallWords(text: string): string[] {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word.length > 0 && !STOP_WORDS.has(word))
    .map((word) => (word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word));
}

export interface RecallResult {
  /** Hook indexes whose concept words all appear in the typed text. */
  mentioned: number[];
  /** Every other hook index, in order. */
  missed: number[];
}

/** An item with no main words (for example "To") can never be shown as covered, so it stays missed. */
export function matchRecall(recall: string, hooks: readonly { concept: string }[]): RecallResult {
  const typed = new Set(recallWords(recall));
  const mentioned: number[] = [];
  const missed: number[] = [];
  hooks.forEach((hook, index) => {
    const words = recallWords(hook.concept);
    const covered = words.length > 0 && words.every((word) => typed.has(word));
    (covered ? mentioned : missed).push(index);
  });
  return { mentioned, missed };
}
