// src/features/practice/joke-coach/lib/trail.ts
/**
 * Score trail: the scores of one joke's versions (Work on a joke) and of one session's attempts
 * (Practice). Pure, so it is tested in plain Node.
 */

/** One reviewed version of the joke and its overall score. */
export interface TrailStep {
  joke: string;
  score: number;
}

/** Keep the trail short: the last few versions are what the person is comparing. */
export const MAX_TRAIL = 8;

/**
 * The trail after one more review. A re-review of the same text replaces that version's score
 * instead of adding a new step, so "Review again" with no edits does not pad the trail.
 */
export function nextTrail(previous: readonly TrailStep[], joke: string, score: number): TrailStep[] {
  const last = previous[previous.length - 1];
  const kept = last && last.joke === joke ? previous.slice(0, -1) : [...previous];
  return [...kept, { joke, score }].slice(-MAX_TRAIL);
}

/**
 * The trail stored before `history` existed: only the previous result. Used so an older saved
 * result still shows its earlier version.
 */
export function trailOf(result: { joke: string; review: { overall_score: number }; history?: TrailStep[] } | null): TrailStep[] {
  if (!result) return [];
  return result.history ?? [{ joke: result.joke, score: result.review.overall_score }];
}

/** "5.5 → 6.8 → 7.4". Empty for an empty list. Digits set the decimals (1 for workshop, 0 for practice). */
export function scoreChain(scores: readonly number[], digits: number): string {
  return scores.map((score) => score.toFixed(digits)).join(" → ");
}
