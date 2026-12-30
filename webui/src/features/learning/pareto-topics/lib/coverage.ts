import type { ParetoTopic } from "../types";

/** Adds up the rough work shares. Null when no topic has an estimate. The total is capped at 100. */
export function coverageOf(topics: ParetoTopic[]): number | null {
  const shares = topics.flatMap((topic) => (topic.workShare === null ? [] : [topic.workShare]));
  if (shares.length === 0) return null;
  return Math.min(100, Math.round(shares.reduce((sum, share) => sum + share, 0)));
}

export interface BarSegment {
  title: string;
  kept: boolean;
  /** Share of the bar, 0 to 100. The segments add up to 100 when any topic has an estimate. */
  width: number;
}

/**
 * One segment per topic that has a work estimate, sized to its share of all the estimates together,
 * so the bar always fills. Topics without an estimate are left out. Empty when none has one.
 */
export function barSegments(topics: ParetoTopic[]): BarSegment[] {
  const rated = topics.filter((topic): topic is ParetoTopic & { workShare: number } => topic.workShare !== null);
  const total = rated.reduce((sum, topic) => sum + topic.workShare, 0);
  if (rated.length === 0 || total <= 0) return [];
  return rated.map((topic) => ({
    title: topic.title,
    kept: topic.kept,
    width: (topic.workShare / total) * 100,
  }));
}
