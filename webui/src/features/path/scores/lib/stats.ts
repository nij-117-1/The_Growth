/** Pure summary of one measure's results. Never judges; it only compares numbers. */
import type { Metric, Score } from "../../types";

export interface Summary {
  /** Oldest first. Results on the same day keep the order they were added. */
  ordered: Score[];
  latest: Score | null;
  /** The first time the best value was reached. */
  best: Score | null;
  previous: Score | null;
  first: Score | null;
  targetReached: boolean;
  /** How far the best result still is from the target. */
  toTarget: number | null;
}

export function beats(a: number, b: number, better: Metric["better"]): boolean {
  return better === "higher" ? a > b : a < b;
}

export function summarize(metric: Metric, scores: Score[]): Summary {
  const ordered = scores.filter((score) => score.metricId === metric.id).sort((a, b) => a.date.localeCompare(b.date));
  const best = ordered.reduce<Score | null>((top, score) => (!top || beats(score.value, top.value, metric.better) ? score : top), null);
  const targetReached = best !== null && metric.target !== null && !beats(metric.target, best.value, metric.better);
  return {
    ordered,
    latest: ordered.at(-1) ?? null,
    previous: ordered.at(-2) ?? null,
    first: ordered[0] ?? null,
    best,
    targetReached,
    toTarget: best && metric.target !== null && !targetReached ? Math.abs(metric.target - best.value) : null,
  };
}
