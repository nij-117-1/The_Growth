// src/features/practice/puzzle/lib/history.ts
/**
 * Pure helpers for the puzzle history: solved state, progress totals, and a per-domain breakdown.
 */
import type { PuzzleRound } from "../types";

/** How many finished or abandoned rounds to keep in the browser. */
export const HISTORY_LIMIT = 30;

/** Solved without first opening the solution. */
export function isSolved(round: PuzzleRound): boolean {
  if (round.gaveUp) return false;
  return round.attempts.some((attempt) => attempt.evaluation.is_correct);
}

export interface DomainStat {
  domain: string;
  total: number;
  solved: number;
}

export interface HistoryStats {
  total: number;
  solved: number;
  /** Average attempts across solved puzzles, or null when none are solved. */
  averageAttemptsToSolve: number | null;
  byDomain: DomainStat[];
}

/** Totals and per-domain solve counts. `rounds` is newest first. */
export function summariseHistory(rounds: readonly PuzzleRound[]): HistoryStats {
  const solvedRounds = rounds.filter(isSolved);
  const averageAttemptsToSolve = solvedRounds.length
    ? solvedRounds.reduce((sum, round) => sum + round.attempts.length, 0) / solvedRounds.length
    : null;

  const domains = new Map<string, DomainStat>();
  for (const round of rounds) {
    const domain = round.settings.target_domain;
    const stat = domains.get(domain) ?? { domain, total: 0, solved: 0 };
    stat.total += 1;
    if (isSolved(round)) stat.solved += 1;
    domains.set(domain, stat);
  }

  return {
    total: rounds.length,
    solved: solvedRounds.length,
    averageAttemptsToSolve,
    byDomain: [...domains.values()].sort((a, b) => b.total - a.total),
  };
}

/** Adds or replaces a round by id, keeps newest first, and caps the list. */
export function upsertRound(rounds: readonly PuzzleRound[], round: PuzzleRound): PuzzleRound[] {
  const others = rounds.filter((item) => item.id !== round.id);
  return [round, ...others].slice(0, HISTORY_LIMIT);
}
