// src/features/practice/clarity-trainer/lib/compare.ts
/**
 * What changed between two attempts on the same scenario. Pure: it reads the saved evaluations
 * and makes no model call.
 */
import type { ClarityAttempt } from "../types";

export interface AttemptChange {
  scoreDelta: number;
  wordsDelta: number;
  fillersRemoved: string[];
  fillersAdded: string[];
  redundantRemoved: number;
}

function normalise(items: string[]): Set<string> {
  return new Set(items.map((item) => item.trim().toLowerCase()).filter(Boolean));
}

function only(from: Set<string>, minus: Set<string>): string[] {
  return [...from].filter((item) => !minus.has(item));
}

export function compareAttempts(previous: ClarityAttempt, latest: ClarityAttempt): AttemptChange {
  const before = previous.evaluation;
  const after = latest.evaluation;
  const fillersBefore = normalise(before.analysis.filler_words);
  const fillersAfter = normalise(after.analysis.filler_words);
  const redundantBefore = normalise(before.analysis.redundant_phrases);
  const redundantAfter = normalise(after.analysis.redundant_phrases);
  return {
    scoreDelta: after.feedback.score - before.feedback.score,
    wordsDelta: after.analysis.word_count - before.analysis.word_count,
    fillersRemoved: only(fillersBefore, fillersAfter),
    fillersAdded: only(fillersAfter, fillersBefore),
    redundantRemoved: only(redundantBefore, redundantAfter).length,
  };
}
