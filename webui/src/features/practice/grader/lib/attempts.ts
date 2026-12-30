// src/features/practice/grader/lib/attempts.ts
/**
 * The trail of grades for one question. A new answer adds a point. Regrading the same answer replaces
 * its point, so "Regenerate" never makes progress look better or worse than the answer really is.
 * Drafts saved before the trail existed have no `attempts` list and are read as one attempt.
 * Pure, so it is tested in plain Node.
 */

/** The longest trail kept for one question. Older points are dropped. */
export const MAX_TRAIL = 6;

export interface GradedTrail {
  score: number;
  graded_question?: string;
  graded_answer?: string;
  attempts?: number[];
}

export interface TrailSummary {
  latest: number;
  best: number;
  /** Change from the try before. Undefined when there is only one point. Rounded to one decimal. */
  change: number | undefined;
}

function cleanScores(values: unknown): number[] {
  if (!Array.isArray(values)) return [];
  return values
    .filter((value): value is number => typeof value === "number" && Number.isFinite(value))
    .map((value) => Math.min(10, Math.max(0, value)));
}

function oneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Scores of earlier tries on this question, oldest first. Empty when the last grade was for another question. */
export function trailFor(previous: GradedTrail | null | undefined, question: string): number[] {
  if (!previous || previous.graded_question !== question) return [];
  const saved = cleanScores(previous.attempts);
  return saved.length > 0 ? saved : [previous.score];
}

/** The trail after grading `answer` to `question` with `score`. */
export function nextTrail(
  previous: GradedTrail | null | undefined,
  graded: { question: string; answer: string },
  score: number,
): number[] {
  const earlier = trailFor(previous, graded.question);
  const sameAnswer =
    previous?.graded_question === graded.question && previous.graded_answer === graded.answer;
  // Same answer again: the newest grade takes the place of the last point rather than adding one.
  const base = sameAnswer && earlier.length > 0 ? earlier.slice(0, -1) : earlier;
  return [...base, score].slice(-MAX_TRAIL);
}

/** Headline numbers for a trail, or null when there is nothing to show yet. */
export function summarizeTrail(scores: readonly number[]): TrailSummary | null {
  if (scores.length === 0) return null;
  const latest = scores[scores.length - 1];
  const change = scores.length > 1 ? oneDecimal(latest - scores[scores.length - 2]) : undefined;
  return { latest, best: Math.max(...scores), change };
}
