/** Round rules for the ear trainer: ten answers, their summary, the key map and the gap between notes. Pure. */
import type { Choice } from "./music";
import { DAILY } from "./ladder";

/** A round is as long as the daily ear target in the music plan. */
export const ROUND_SIZE = DAILY.earAnswers;

/** One answer in the current round. `label` is the sound that was played (the right answer). */
export interface RoundAnswer {
  label: string;
  correct: boolean;
}

export interface RoundSummary {
  right: number;
  total: number;
  /** Sounds missed this round, most missed first, then by name. */
  misses: { label: string; count: number }[];
}

export function summariseRound(answers: readonly RoundAnswer[]): RoundSummary {
  const missed = new Map<string, number>();
  let right = 0;
  for (const answer of answers) {
    if (answer.correct) right += 1;
    else missed.set(answer.label, (missed.get(answer.label) ?? 0) + 1);
  }
  const misses = [...missed]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  return { right, total: answers.length, misses };
}

/** Maps a digit key ("1" to "9") to a 0-based choice index, or null when it is not one of the answers. */
export function choiceForKey(key: string, count: number): number | null {
  if (!/^[1-9]$/.test(key)) return null;
  const index = Number(key) - 1;
  return index < count ? index : null;
}

/** Signed semitones from the first note to the last: positive is up, negative is down, 0 is the same note. */
export function semitoneSpan(choice: Choice): number {
  return choice.steps[choice.steps.length - 1] - choice.steps[0];
}
