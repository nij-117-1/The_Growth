// src/features/learning/memory-revision/lib/queue.ts
/**
 * Pure "Due now" queue. Reviewed sets that are due come first, most overdue first. Sets never
 * reviewed (new) follow, oldest first, up to a daily limit. The limit counts new sets already
 * started in the last 24 hours, so reloading the page does not hand out more.
 */
import type { MemorySet } from "../types";
import { isNewSet } from "./review-set";
import { MS_PER_DAY } from "./scheduler";

export const DEFAULT_NEW_PER_DAY = 10;

export interface DueQueue {
  /** Sets to review now, in order. */
  items: MemorySet[];
  /** Length of `items`. */
  count: number;
  /** How many of `items` are new. */
  newCount: number;
  /** New sets that are due but held back by the daily limit. */
  deferredNew: number;
  /** Earliest dueAt after now among sets not in the queue, or null. */
  nextDueAt: string | null;
}

function dueMs(set: MemorySet): number {
  const ms = Date.parse(set.dueAt);
  // An unreadable date counts as due long ago, so the set is never lost.
  return Number.isFinite(ms) ? ms : 0;
}

/** New sets whose first review happened in the 24 hours before `nowMs`. */
function newStartedToday(sets: readonly MemorySet[], nowMs: number): number {
  let started = 0;
  for (const set of sets) {
    const first = set.reviewLog?.[0];
    if (first && set.timesReviewed === (set.reviewLog?.length ?? 0)) {
      const at = Date.parse(first.at);
      if (at <= nowMs && nowMs - at < MS_PER_DAY) started += 1;
    }
  }
  return started;
}

export function buildDueQueue(sets: readonly MemorySet[], now: Date, newPerDay: number = DEFAULT_NEW_PER_DAY): DueQueue {
  const nowMs = now.getTime();
  const due = sets.filter((set) => dueMs(set) <= nowMs);
  const reviewed = due.filter((set) => !isNewSet(set)).sort((a, b) => dueMs(a) - dueMs(b));
  const fresh = due.filter(isNewSet).sort((a, b) => dueMs(a) - dueMs(b));
  const allowance = Math.max(0, Math.floor(newPerDay) - newStartedToday(sets, nowMs));
  const newItems = fresh.slice(0, allowance);
  const items = [...reviewed, ...newItems];

  let nextDueAt: string | null = null;
  let nextMs = Infinity;
  for (const set of sets) {
    const ms = dueMs(set);
    if (ms > nowMs && ms < nextMs) {
      nextMs = ms;
      nextDueAt = set.dueAt;
    }
  }
  return { items, count: items.length, newCount: newItems.length, deferredNew: fresh.length - newItems.length, nextDueAt };
}
