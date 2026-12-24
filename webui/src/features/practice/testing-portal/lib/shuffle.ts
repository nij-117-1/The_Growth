// src/features/practice/testing-portal/lib/shuffle.ts
/**
 * Models favour some letters for the right answer, which makes a quiz guessable.
 * This moves the options to random places and updates the answer key. A question
 * whose explanation names a letter is left as it is, so the text stays true.
 */
import type { McqItem } from "../types";

const LETTERS = ["A", "B", "C", "D"] as const;
const NAMES_A_LETTER = /\b(?:[Oo]ption|[Aa]nswer|[Cc]hoice)s?\s+\(?[A-D]\b|\([A-D]\)|\b(?:all|none|both) of the\b/;

export function shuffleOptions(item: McqItem, random: () => number = Math.random): McqItem {
  const texts = LETTERS.map((letter) => item.options[letter]);
  if (NAMES_A_LETTER.test(`${item.explanation} ${texts.join(" ")}`)) return item;
  const order = [0, 1, 2, 3];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const correct = LETTERS.indexOf(item.correct_answer as (typeof LETTERS)[number]);
  return {
    ...item,
    options: { A: texts[order[0]], B: texts[order[1]], C: texts[order[2]], D: texts[order[3]] },
    correct_answer: LETTERS[order.indexOf(correct)],
  };
}
