// src/features/learning/memory-revision/lib/review-set.ts
/**
 * Pure: applies one graded review to a saved memory set. Existing fields are never dropped.
 * Sets saved before the scheduler get their state lazily from the old Leitner box.
 */
import { BOX_INTERVAL_DAYS, MAX_BOX } from "../../memory-questions/lib/review";
import type { MemorySet, SetReviewLogEntry } from "../types";
import {
  DEFAULT_EASE,
  MIN_INTERVAL_DAYS,
  normalizeSchedulerState,
  schedule,
  type Grade,
  type SchedulerState,
} from "./scheduler";

export const SET_REVIEW_LOG_LIMIT = 200;

/** The scheduler state of a set, using stored fields when present and the old box otherwise. */
export function schedulerStateOf(set: MemorySet): SchedulerState {
  if (set.sched) return normalizeSchedulerState({ ...set.sched, dueAt: set.dueAt }, set.dueAt);
  const box = Number.isFinite(set.box) ? Math.min(Math.max(0, Math.floor(set.box)), MAX_BOX) : 0;
  const reviewed = (set.timesReviewed ?? 0) > 0;
  const misses = Math.max(0, (set.timesReviewed ?? 0) - (set.timesRemembered ?? 0));
  return normalizeSchedulerState(
    {
      // A never-reviewed set is new (repetitions 0), even though it sits in box 1.
      repetitions: reviewed ? box : 0,
      intervalDays: reviewed ? Math.max(BOX_INTERVAL_DAYS[box], MIN_INTERVAL_DAYS) : 1,
      ease: DEFAULT_EASE,
      lapses: misses,
      dueAt: set.dueAt,
    },
    set.dueAt,
  );
}

/** True when the set has never been reviewed. */
export function isNewSet(set: Pick<MemorySet, "timesReviewed">): boolean {
  return (set.timesReviewed ?? 0) === 0;
}

/** Returns the set after one review. The old box and counters are kept in step for older screens. */
export function applyGrade(set: MemorySet, grade: Grade, now: Date): MemorySet {
  const result = schedule(schedulerStateOf(set), grade, now);
  const remembered = grade !== "again";
  const entry: SetReviewLogEntry = { at: now.toISOString(), grade, early: result.early };
  const state = result.state;
  return {
    ...set,
    sched: { intervalDays: state.intervalDays, ease: state.ease, repetitions: state.repetitions, lapses: state.lapses },
    dueAt: state.dueAt,
    box: result.unchanged ? set.box : Math.min(state.repetitions, MAX_BOX),
    timesReviewed: (set.timesReviewed ?? 0) + 1,
    timesRemembered: (set.timesRemembered ?? 0) + (remembered ? 1 : 0),
    lastReviewedAt: now.toISOString(),
    lastReviewEarly: result.early,
    reviewLog: [...(set.reviewLog ?? []), entry].slice(-SET_REVIEW_LOG_LIMIT),
    updatedAt: now.toISOString(),
  };
}
