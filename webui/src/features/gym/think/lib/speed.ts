/** Answer times in Timed mode. Pure. A time is always reported together with accuracy. */
import type { Progress } from "./progress";
import { TIMED_KINDS, type QuestionKind, type Skill, type TimedKind } from "./types";

/** Stored times needed before we call something "usual". */
const USUAL_MIN = 3;

export interface Answered {
  skill: Skill;
  kind: QuestionKind;
  correct: boolean;
  ms: number;
}

export interface SpeedRow {
  kind: TimedKind;
  right: number;
  total: number;
  /** Median time of the right answers, or null when none were right. */
  medianMs: number | null;
  /** Median of earlier right answers, or null when there are too few. */
  usualMs: number | null;
}

export function median(values: readonly number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** One row per timed kind in the session. `before` is the progress from before the session. */
export function speedRows(answers: readonly Answered[], before: Progress): SpeedRow[] {
  return TIMED_KINDS.flatMap((kind) => {
    const own = answers.filter((a) => a.kind === kind);
    if (!own.length) return [];
    const right = own.filter((a) => a.correct);
    const earlier = before[own[0].skill].times[kind] ?? [];
    return [
      {
        kind,
        right: right.length,
        total: own.length,
        medianMs: median(right.map((a) => a.ms)),
        usualMs: earlier.length >= USUAL_MIN ? median(earlier) : null,
      },
    ];
  });
}

export const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
