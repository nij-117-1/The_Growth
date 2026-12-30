/** Pure helpers that describe how a result moved. They say signed numbers and whether the move is better; they never judge the person. */
import type { Metric } from "../../types";
import { beats } from "./stats";
import { formatValue } from "./values";

export type Verdict = "better" | "worse" | "same";

export interface Change {
  /** A signed amount such as "+1 pieces" or "−3.2 s", or "Same". */
  headline: string;
  verdict: Verdict;
}

const EPSILON = 0.005;

/** How `now` moved from `then`, and whether that is better for this measure. */
export function describeChange(metric: Metric, now: number, then: number): Change {
  const gap = Math.abs(now - then);
  if (gap < EPSILON) return { headline: "Same", verdict: "same" };
  const amount = metric.unit === "%" ? `${Number(gap.toFixed(2))} points` : formatValue(gap, metric.unit);
  const sign = now > then ? "+" : "−";
  return { headline: `${sign}${amount}`, verdict: beats(now, then, metric.better) ? "better" : "worse" };
}

/**
 * How far the best result has come from the first one towards the target, from 0 to 1.
 * Null when there is no target, or when the first result already equals the target.
 */
export function progressToTarget(metric: Metric, first: number, best: number): number | null {
  if (metric.target === null) return null;
  const span = metric.target - first;
  if (span === 0) return null;
  return Math.min(1, Math.max(0, (best - first) / span));
}
