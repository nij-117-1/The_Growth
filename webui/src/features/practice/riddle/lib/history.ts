// src/features/practice/riddle/lib/history.ts
/**
 * Pure helpers for the riddle history list: archiving a round, reading its status,
 * and building a short label for a list row. No React or storage here, so they are easy to test.
 */
import type { RiddleHistoryEntry, RiddleRound } from "../types";

/** Most recent riddles kept; older entries drop off the end. */
export const HISTORY_LIMIT = 25;

/** Whether the latest attempt in a round was correct. */
export function isRoundSolved(round: RiddleRound): boolean {
  const latest = round.attempts[round.attempts.length - 1];
  return latest?.evaluation.is_correct ?? false;
}

/** Adds the round to the front of the history. A null round changes nothing. */
export function archiveRound(
  history: RiddleHistoryEntry[],
  round: RiddleRound | null,
  savedAt: string,
  id: string,
): RiddleHistoryEntry[] {
  if (!round) return history;
  return [{ id, savedAt, round }, ...history].slice(0, HISTORY_LIMIT);
}

/** Status word for a history row: solved, solution revealed, or not solved. */
export function roundStatus(round: RiddleRound): "Solved" | "Solution revealed" | "Not solved" {
  if (round.gaveUp) return "Solution revealed";
  if (isRoundSolved(round)) return "Solved";
  return "Not solved";
}

/** First line of the riddle, trimmed, for a list row. */
export function riddleTitle(riddleText: string, maxLength = 90): string {
  const firstLine = riddleText.split("\n").find((line) => line.trim().length > 0) ?? "";
  const plain = firstLine.replace(/[*_`#>]/g, "").trim();
  return plain.length > maxLength ? `${plain.slice(0, maxLength - 1)}…` : plain;
}

export interface RiddleStats {
  /** Riddles with at least one guess, or whose answer was revealed. */
  played: number;
  solved: number;
  /** Solved on the first guess with no hints. */
  firstTry: number;
}

/** Counts for the session: the riddle on screen plus the past ones. Untouched riddles are left out. */
export function riddleStats(history: RiddleHistoryEntry[], current: RiddleRound | null): RiddleStats {
  const rounds = [...(current ? [current] : []), ...history.map((entry) => entry.round)];
  const stats: RiddleStats = { played: 0, solved: 0, firstTry: 0 };
  for (const round of rounds) {
    if (round.attempts.length === 0 && !round.gaveUp) continue;
    stats.played += 1;
    if (roundStatus(round) !== "Solved") continue;
    stats.solved += 1;
    if (round.attempts.length === 1 && !round.hints?.length) stats.firstTry += 1;
  }
  return stats;
}
