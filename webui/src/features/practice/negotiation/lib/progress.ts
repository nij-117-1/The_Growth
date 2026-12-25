// src/features/practice/negotiation/lib/progress.ts
/** Progress across finished negotiations kept by the page. Pure functions. */
import type { NegotiationHistoryEntry } from "../types";

/** Keeps the list short enough to store and to read. */
export const MAX_HISTORY = 30;

/** Adds a finished negotiation. The newest comes first; a repeat of the same session replaces the old entry. */
export function recordSession(history: NegotiationHistoryEntry[], entry: NegotiationHistoryEntry): NegotiationHistoryEntry[] {
  return [entry, ...history.filter((item) => item.scenarioId !== entry.scenarioId)].slice(0, MAX_HISTORY);
}

export function averageScore(history: Pick<NegotiationHistoryEntry, "score">[]): number | null {
  if (history.length === 0) return null;
  const total = history.reduce((sum, entry) => sum + entry.score, 0);
  return Math.round(total / history.length);
}
