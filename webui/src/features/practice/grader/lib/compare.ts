// src/features/practice/grader/lib/compare.ts
/**
 * Finds the score of the last try at the same question. A grade for a different question is never
 * compared, so the "up / down" note only ever compares like with like. Pure, so it is tested in plain Node.
 */

export interface GradedAttempt {
  score: number;
  graded_question?: string;
}

/** The previous score for this question, or undefined when there is no earlier try on it. */
export function previousScoreFor(previous: GradedAttempt | null | undefined, question: string): number | undefined {
  return previous && previous.graded_question === question ? previous.score : undefined;
}
