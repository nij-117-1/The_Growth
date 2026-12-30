// src/features/practice/testing-portal/lib/answer-label.ts
/**
 * The short name an expert answer is listed under in "Past results": the question, with
 * whitespace collapsed and a long question cut at a word boundary.
 */

export const ANSWER_LABEL_MAX = 80;

export function answerLabel(question: string): string {
  const collapsed = question.replace(/\s+/g, " ").trim();
  if (!collapsed) return "Untitled question";
  if (collapsed.length <= ANSWER_LABEL_MAX) return collapsed;
  const cut = collapsed.slice(0, ANSWER_LABEL_MAX - 1);
  const lastSpace = cut.lastIndexOf(" ");
  const base = lastSpace > ANSWER_LABEL_MAX / 2 ? cut.slice(0, lastSpace) : cut;
  return `${base}…`;
}
