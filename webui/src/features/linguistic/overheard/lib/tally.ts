/** Answers given during this visit to the page. Pure: no storage, so nothing is kept between visits. */
export interface Tally {
  right: number;
  answered: number;
}

export const EMPTY_TALLY: Tally = { right: 0, answered: 0 };

export function recordAnswer(tally: Tally, correct: boolean): Tally {
  return { right: tally.right + (correct ? 1 : 0), answered: tally.answered + 1 };
}

/** Plain words for the visit summary. Null until the first answer, so nothing is shown before it matters. */
export function tallyText(tally: Tally): string | null {
  if (tally.answered === 0) return null;
  const word = tally.answered === 1 ? "question" : "questions";
  return `This visit: ${tally.right} of ${tally.answered} ${word} right.`;
}
