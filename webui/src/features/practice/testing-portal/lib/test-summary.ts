/**
 * The rows of the summary shown when a test is sent in: each question, the answer given, and the
 * right answer. Pure and client-safe. An unanswered question counts as wrong, as the server grades it.
 */
import type { McqItem } from "../types";

export type SummaryStatus = "right" | "wrong" | "none";

export interface SummaryRow {
  index: number;
  questionText: string;
  options: McqItem["options"];
  /** The option the person chose, or undefined when they gave no answer. */
  chosen: string | undefined;
  /** The right answer. Empty when the server has not sent it. */
  correct: string;
  explanation: string;
  status: SummaryStatus;
}

export interface TestSummary {
  right: number;
  total: number;
  rows: SummaryRow[];
}

export function summarizeTest(
  questions: readonly McqItem[],
  selectedFor: (question: McqItem) => string | undefined,
): TestSummary {
  const rows: SummaryRow[] = questions.map((question, index) => {
    const chosen = selectedFor(question);
    const status: SummaryStatus = chosen === undefined ? "none" : chosen === question.correct_answer ? "right" : "wrong";
    return {
      index,
      questionText: question.question_text,
      options: question.options,
      chosen,
      correct: question.correct_answer,
      explanation: question.explanation,
      status,
    };
  });
  return { right: rows.filter((row) => row.status === "right").length, total: rows.length, rows };
}
