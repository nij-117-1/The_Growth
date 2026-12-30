// src/features/practice/testing-portal/lib/theoretical-progress.ts
/**
 * Pure progress summary for a set of theoretical questions: how many are answered and graded,
 * the average grade, and the first question that still needs a grade. Used by the result panel
 * so the person can see how far through the set they are.
 */

export interface TheoreticalProgressItem {
  answer?: string;
  grade?: { score: number };
}

export interface TheoreticalProgress {
  total: number;
  answered: number;
  graded: number;
  /** Mean grade out of 10, rounded to one decimal. Null until something is graded. */
  averageScore: number | null;
  /** Index of the first question that has no grade yet, or null when all are graded (or there are none). */
  nextIndex: number | null;
}

export function summarizeTheoreticalProgress(
  questions: readonly { question_text: string }[],
  saved: Record<string, TheoreticalProgressItem | undefined>,
): TheoreticalProgress {
  let answered = 0;
  let graded = 0;
  let scoreTotal = 0;
  let nextIndex: number | null = null;

  questions.forEach((question, index) => {
    const item = saved[question.question_text];
    if (item?.answer?.trim()) answered += 1;
    if (item?.grade) {
      graded += 1;
      scoreTotal += item.grade.score;
    } else if (nextIndex === null) {
      nextIndex = index;
    }
  });

  const averageScore = graded > 0 ? Math.round((scoreTotal / graded) * 10) / 10 : null;
  return { total: questions.length, answered, graded, averageScore, nextIndex };
}

/** "2 of 5 graded · average 7.5 / 10", or a prompt when nothing is graded yet. */
export function describeTheoreticalProgress(progress: TheoreticalProgress): string {
  if (progress.total === 0) return "";
  if (progress.graded === 0) {
    return progress.answered === 0
      ? "Answer a question, then grade it to see your score."
      : `${progress.answered} of ${progress.total} answered. Grade them to see your score.`;
  }
  const average = progress.averageScore === null ? "" : ` · average ${progress.averageScore.toFixed(1)} / 10`;
  return `${progress.graded} of ${progress.total} graded${average}`;
}
