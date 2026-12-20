// src/features/practice/clarity-trainer/lib/progress.ts
/** Progress across scenarios in one session: scores and filler words. Pure. */
import type { ClarityHistoryEntry } from "../types";

/** Keeps the history short enough to store and to read. */
export const MAX_HISTORY = 30;

export interface AttemptRecord {
  roundId: string;
  title: string;
  startedAt: string;
  score: number;
  fillers: string[];
}

/** Adds one evaluated attempt. The most recently worked scenario comes first. */
export function recordAttempt(history: ClarityHistoryEntry[], record: AttemptRecord): ClarityHistoryEntry[] {
  const existing = history.find((entry) => entry.roundId === record.roundId);
  const updated: ClarityHistoryEntry = existing
    ? {
        ...existing,
        title: record.title,
        scores: [...existing.scores, record.score],
        fillers: [...existing.fillers, ...record.fillers],
      }
    : {
        roundId: record.roundId,
        title: record.title,
        startedAt: record.startedAt,
        scores: [record.score],
        fillers: [...record.fillers],
      };
  const others = history.filter((entry) => entry.roundId !== record.roundId);
  return [updated, ...others].slice(0, MAX_HISTORY);
}

export interface OverallStats {
  rounds: number;
  attempts: number;
  /** Average over every attempt. 0 when there are none. */
  averageScore: number;
}

export function overallStats(history: ClarityHistoryEntry[]): OverallStats {
  const scores = history.flatMap((entry) => entry.scores);
  const total = scores.reduce((sum, score) => sum + score, 0);
  return {
    rounds: history.length,
    attempts: scores.length,
    averageScore: scores.length ? total / scores.length : 0,
  };
}

/** The filler words used most often across all attempts, most frequent first. */
export function topFillers(history: ClarityHistoryEntry[], limit = 3): { word: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const entry of history) {
    for (const raw of entry.fillers) {
      const word = raw.trim().toLowerCase();
      if (word) counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word, count]) => ({ word, count }));
}
