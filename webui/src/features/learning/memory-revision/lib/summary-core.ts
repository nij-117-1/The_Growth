// src/features/learning/memory-revision/lib/summary-core.ts
/** Pure part of getMemorySummary, split out so it can be tested without the file store. */
import type { MemorySet } from "../types";
import { MS_PER_DAY } from "./scheduler";

/** Stable shape for the Progress Hub. Add fields; do not rename or remove them. */
export interface MemorySummary {
  /** Saved sets in the scope. */
  totalCards: number;
  /** Sets whose dueAt is at or before asOf (not limited by the daily new-card cap). */
  dueNow: number;
  /** Graded reviews in the 7 days before asOf. */
  reviewedLast7Days: number;
  /** Share of reviews in the last 30 days graded Hard, Good or Easy, 0 to 100. Null below MIN_REVIEWS_FOR_RETENTION reviews. */
  retentionLast30DaysPercent: number | null;
  /** Earliest dueAt after asOf (ISO), or null when nothing is scheduled later. */
  nextDueAt: string | null;
}

export const MIN_REVIEWS_FOR_RETENTION = 5;

export function computeMemorySummary(sets: readonly MemorySet[], asOf: Date | number): MemorySummary {
  const nowMs = typeof asOf === "number" ? asOf : asOf.getTime();
  let dueNow = 0;
  let last7 = 0;
  let last30 = 0;
  let recalled30 = 0;
  let nextMs = Infinity;
  let nextDueAt: string | null = null;

  for (const set of sets) {
    const due = Date.parse(set.dueAt);
    if (Number.isFinite(due)) {
      if (due <= nowMs) dueNow += 1;
      else if (due < nextMs) {
        nextMs = due;
        nextDueAt = set.dueAt;
      }
    } else {
      dueNow += 1;
    }

    if (set.reviewLog && set.reviewLog.length > 0) {
      for (const entry of set.reviewLog) {
        const at = Date.parse(entry.at);
        if (!Number.isFinite(at) || at > nowMs) continue;
        const age = nowMs - at;
        if (age < 7 * MS_PER_DAY) last7 += 1;
        if (age < 30 * MS_PER_DAY) {
          last30 += 1;
          if (entry.grade !== "again") recalled30 += 1;
        }
      }
    } else if (set.lastReviewedAt) {
      // Older set with no log: its last review still counts for activity, not for retention.
      const at = Date.parse(set.lastReviewedAt);
      if (Number.isFinite(at) && at <= nowMs && nowMs - at < 7 * MS_PER_DAY) last7 += 1;
    }
  }

  return {
    totalCards: sets.length,
    dueNow,
    reviewedLast7Days: last7,
    retentionLast30DaysPercent: last30 >= MIN_REVIEWS_FOR_RETENTION ? Math.round((recalled30 / last30) * 100) : null,
    nextDueAt,
  };
}
