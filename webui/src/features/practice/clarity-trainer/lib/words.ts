// src/features/practice/clarity-trainer/lib/words.ts
/** Word counts for the writing box and the ideal-length target. Pure, so it is easy to test. */

/** Conversational speaking pace, used to turn an ideal length in seconds into a word target. */
export const SPEAKING_WORDS_PER_SECOND = 2.5;

export function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function targetWords(seconds: number): number {
  return Math.round(seconds * SPEAKING_WORDS_PER_SECOND);
}
