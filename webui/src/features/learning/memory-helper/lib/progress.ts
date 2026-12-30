// src/features/learning/memory-helper/lib/progress.ts
/**
 * Review progress for a retention plan (pure: no React, so it can be unit tested).
 * Indexes outside the plan, and repeats, are ignored so a stale saved list cannot
 * show "4 of 3 done".
 */

export interface PlanProgress {
  done: number;
  total: number;
  allDone: boolean;
}

export function planProgress(total: number, completed: readonly number[] | undefined): PlanProgress {
  const valid = new Set((completed ?? []).filter((index) => Number.isInteger(index) && index >= 0 && index < total));
  return { done: valid.size, total, allDone: total > 0 && valid.size === total };
}
