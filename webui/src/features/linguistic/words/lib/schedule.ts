/** Pure display rules for My Words: when each word is due, how far it has got, and the list order. */
import { MAX_BOX, earliestDueAt, isDue } from "../../../learning/memory-questions/lib/review";
import type { SavedWord, WordSource } from "../types";

/** A word at this box or higher counts as well known. Matches the earlier "well known" count. */
export const WELL_KNOWN_BOX = 3;

export const SOURCE_LABELS: Record<WordSource, string> = {
  "word-of-the-day": "Word of the Day",
  sentence: "Sentence of the Day",
  idiom: "Idioms",
  translator: "Translator",
  lesson: "Lesson",
  mistake: "A mistake you made",
  engine: "Practice",
};

/** Plain wait time from now until `ms` in the future, e.g. "in 3 h". Past or zero is "now". */
export function formatUntil(ms: number): string {
  if (ms < 60_000) return "in under a minute";
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `in ${minutes} min`;
  const hours = Math.round(ms / 3_600_000);
  if (hours < 24) return `in ${hours} h`;
  const days = Math.round(ms / 86_400_000);
  return days === 1 ? "in 1 day" : `in ${days} days`;
}

/** Whether the word is due, and when it next comes back if it is not. */
export function wordStatus(word: SavedWord, now: Date): { due: boolean; label: string } {
  if (isDue(word, now)) return { due: true, label: "Due now" };
  return { due: false, label: formatUntil(Date.parse(word.dueAt) - now.getTime()) };
}

/** The earliest future review, as a label, or null when nothing is scheduled. */
export function nextReviewLabel(words: readonly SavedWord[], now: Date): string | null {
  const next = earliestDueAt(words, now);
  return next ? formatUntil(Date.parse(next) - now.getTime()) : null;
}

export interface WordCounts {
  readyNow: number;
  comingUp: number;
  wellKnown: number;
}

export function countWords(words: readonly SavedWord[], now: Date): WordCounts {
  let readyNow = 0;
  let wellKnown = 0;
  for (const word of words) {
    if (isDue(word, now)) readyNow += 1;
    if (word.box >= WELL_KNOWN_BOX) wellKnown += 1;
  }
  return { readyNow, comingUp: words.length - readyNow, wellKnown };
}

/** Words ready now first (longest overdue first), then the rest by the soonest review. */
export function orderForList(words: readonly SavedWord[], now: Date): SavedWord[] {
  const ready = words.filter((word) => isDue(word, now));
  const later = words.filter((word) => !isDue(word, now));
  const byDue = (a: SavedWord, b: SavedWord) => Date.parse(a.dueAt) - Date.parse(b.dueAt);
  return [...ready.sort(byDue), ...later.sort(byDue)];
}

/** Memory stage of a word, 0 (new) to MAX_BOX (strongest), for a row of dots. */
export function stageOf(word: SavedWord): { stage: number; of: number } {
  return { stage: Math.min(Math.max(word.box, 0), MAX_BOX), of: MAX_BOX };
}
