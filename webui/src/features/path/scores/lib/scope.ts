/** Pure helper: keeps only the measures and results that belong to one path. */
import type { Metric, Score, ScoreDoc } from "../../types";

export interface PathScores {
  metrics: Metric[];
  scores: Score[];
}

/** A result is shown only when its measure belongs to the same path. */
export function scoresForPath(doc: ScoreDoc, pathId: string): PathScores {
  const metrics = doc.metrics.filter((m) => m.pathId === pathId);
  const ids = new Set(metrics.map((m) => m.id));
  const scores = doc.scores.filter((s) => s.pathId === pathId && ids.has(s.metricId));
  return { metrics, scores };
}
