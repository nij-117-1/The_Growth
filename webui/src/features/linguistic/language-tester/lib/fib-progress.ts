/**
 * Pure helpers for fill-in-the-blank practice: where the gap sits in a sentence, the clues a learner
 * can ask for, and the summary once every sentence is done. Safe on the server and in the browser.
 */
import type { FibAnswer, FibQuestion } from "../types";

const BLANK = /_{3,}/;

/** The sentence split around its first gap, or null when the sentence has no gap. */
export function splitAtBlank(sentence: string): { before: string; after: string } | null {
  const match = BLANK.exec(sentence);
  if (!match) return null;
  return { before: sentence.slice(0, match.index), after: sentence.slice(match.index + match[0].length) };
}

/** The first letter, with the rest shown as underscores. Spaces stay, so phrases keep their shape. */
export function letterHint(word: string): string {
  return Array.from(word.trim())
    .map((ch, i) => (i === 0 || ch === " " ? ch : "_"))
    .join("");
}

/** How many letters the word has, not counting spaces. */
export function letterCount(word: string): number {
  return Array.from(word).filter((ch) => ch !== " ").length;
}

/** A sentence counts as done once it is revealed or answered correctly. */
export function isDoneEntry(entry: FibAnswer | undefined): boolean {
  return Boolean(entry?.revealed || entry?.evaluation?.is_correct);
}

/** Correct means graded right and not given up on. */
export function isCorrectEntry(entry: FibAnswer | undefined): boolean {
  return entry?.evaluation?.is_correct === true && entry.revealed !== true;
}

export interface FibSummary {
  total: number;
  done: number;
  correct: number;
  /** Sentences not answered correctly, with their position, for the summary and a retry. */
  missed: { index: number; question: FibQuestion }[];
}

export function summarise(questions: readonly FibQuestion[], progress: Record<string, FibAnswer>): FibSummary {
  const entries = questions.map((_, index) => progress[index]);
  const missed = questions.flatMap((question, index) => (isCorrectEntry(entries[index]) ? [] : [{ index, question }]));
  return {
    total: questions.length,
    done: entries.filter(isDoneEntry).length,
    correct: questions.length - missed.length,
    missed,
  };
}
