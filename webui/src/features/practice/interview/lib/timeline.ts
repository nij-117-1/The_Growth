// src/features/practice/interview/lib/timeline.ts
/**
 * The question-by-question strip shown in the session header: which questions are scored, which one
 * is being answered, and which are still to come. Pure, so it can be tested in plain Node.
 */

export type TimelineStep =
  | { number: number; state: "scored"; score: number }
  | { number: number; state: "current" }
  | { number: number; state: "upcoming" };

/**
 * @param total the planned number of questions (max_questions)
 * @param scores the overall score of each answered question, in order
 * @param live true while the interview still has questions to answer (not ended)
 */
export function questionTimeline(total: number, scores: number[], live: boolean): TimelineStep[] {
  const count = Math.max(0, Math.min(Math.floor(total), 50));
  return Array.from({ length: count }, (_, index): TimelineStep => {
    const number = index + 1;
    if (index < scores.length) return { number, state: "scored", score: scores[index] };
    if (live && index === scores.length) return { number, state: "current" };
    return { number, state: "upcoming" };
  });
}
