// src/features/practice/testing-portal/lib/quiz-progress.ts
/**
 * Pure progress for one MCQ set: the score, how many questions are answered, and the
 * "sure but wrong" misses (the learner said they were sure and then got it wrong). Those are the
 * ones to re-read first. Confidence is optional, so older saved answers without it still count.
 */
import type { McqItem } from "../types";

export type Confidence = "guess" | "fair" | "sure";

export const CONFIDENCE_OPTIONS: readonly { value: Confidence; label: string }[] = [
  { value: "guess", label: "Guessed" },
  { value: "fair", label: "Fairly sure" },
  { value: "sure", label: "Sure" },
];

/** The saved answer for one question, as stored in the quiz record. */
export interface AnswerRecord {
  selected?: string;
  confidence?: Confidence;
  /** Practice: wrong picks that were tried again. Each one is a retry (fewer XP). */
  wrongTries?: number;
  /** Practice: the hint was opened (fewer XP). */
  hintUsed?: boolean;
  /** The answer was shown (counts 0 for the set). */
  shown?: boolean;
}

export interface QuizProgress {
  total: number;
  answered: number;
  right: number;
  wrong: number;
  /** Indexes (in set order) of questions answered wrong while marked "sure". */
  sureWrong: number[];
}

export function summarizeQuiz(
  questions: readonly McqItem[],
  answers: Record<string, AnswerRecord | undefined>
): QuizProgress {
  const progress: QuizProgress = { total: questions.length, answered: 0, right: 0, wrong: 0, sureWrong: [] };
  questions.forEach((question, index) => {
    const saved = answers[question.question_text];
    if (saved?.selected === undefined) return;
    progress.answered += 1;
    if (saved.selected === question.correct_answer) {
      progress.right += 1;
      return;
    }
    progress.wrong += 1;
    if (saved.confidence === "sure") progress.sureWrong.push(index);
  });
  return progress;
}
