// src/features/practice/foresight-trainer/lib/progress.ts
/**
 * Pure helpers for scores and for progress across finished scenarios on this device. The overall
 * score is computed here from the five dimensions, so the model does not have to do arithmetic.
 */
import type { ForesightHistoryEntry, Scores } from "../types";

/** Keeps the list short enough to store and to read. */
export const MAX_HISTORY = 30;

/** The mean of the five dimensions, to one decimal place. */
export function overallOf(scores: Scores): number {
  const values = Object.values(scores);
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  return Math.round(mean * 10) / 10;
}

/** Adds a finished scenario. The newest comes first; a repeat of the same scenario replaces the old entry. */
export function recordScenario(
  history: ForesightHistoryEntry[],
  entry: ForesightHistoryEntry,
): ForesightHistoryEntry[] {
  return [entry, ...history.filter((item) => item.scenarioId !== entry.scenarioId)].slice(0, MAX_HISTORY);
}

/** The average overall score across finished scenarios, to one decimal place, or null when there are none. */
export function averageOverall(history: ForesightHistoryEntry[]): number | null {
  if (history.length === 0) return null;
  const total = history.reduce((sum, entry) => sum + entry.average, 0);
  return Math.round((total / history.length) * 10) / 10;
}
