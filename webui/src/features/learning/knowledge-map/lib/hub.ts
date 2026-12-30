/**
 * Pure helpers for the Maps & Skills list: which map to show first, and how far each map has got.
 * No server or browser imports, so they can be tested in plain Node.
 */
import type { KnowledgeMapSummary } from "../types";

/** Most recently changed first. Ties keep their order. */
export function sortRecentFirst<T extends Pick<KnowledgeMapSummary, "updatedAt">>(maps: readonly T[]): T[] {
  return [...maps].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || 0);
}

/** Points the learner has written or pinned, out of all points. Never negative, never above 100%. */
export function yoursOf(map: Pick<KnowledgeMapSummary, "points" | "toExplore">): number {
  return Math.max(0, map.points - map.toExplore);
}

/** Share of points that are the learner's, as a whole percentage for the progress bar. */
export function percentYours(map: Pick<KnowledgeMapSummary, "points" | "toExplore">): number {
  if (map.points <= 0) return 0;
  return Math.min(100, Math.round((yoursOf(map) / map.points) * 100));
}

/** Plain-language summary for a card, for sighted and screen reader users alike. */
export function progressLabel(map: Pick<KnowledgeMapSummary, "points" | "toExplore">): string {
  const points = map.points === 1 ? "1 point" : `${map.points} points`;
  if (map.points <= 1) return points;
  if (map.toExplore === 0) return `${points}, all yours`;
  return `${points}: ${yoursOf(map)} yours, ${map.toExplore} to explore`;
}
