// src/features/linguistic/language-profiles/lib/hub-progress.ts
/**
 * Counts for the Linguistic hub's progress strip. Pure: the caller passes the saved words and the
 * clock, so this can be tested in plain Node.
 */
import { dueWords } from "../../words/lib/words";
import type { SavedWord } from "../../words/types";

/** A word in this Leitner box or higher has been answered right several times in a row (a review gap of a week or more). */
export const KNOWN_BOX = 3;

export interface HubProgress {
  /** Saved words in the target language. */
  saved: number;
  /** Of those, the ones due for review now. */
  due: number;
  /** Of those, the ones at box KNOWN_BOX or higher. */
  known: number;
}

export function hubProgress(words: SavedWord[], targetLanguage: string, now: Date): HubProgress {
  const target = targetLanguage.trim().toLowerCase();
  const mine = words.filter((word) => word.language.trim().toLowerCase() === target);
  return {
    saved: mine.length,
    due: dueWords(mine, targetLanguage, now).length,
    known: mine.filter((word) => word.box >= KNOWN_BOX).length,
  };
}
