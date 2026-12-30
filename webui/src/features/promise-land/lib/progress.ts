// src/features/promise-land/lib/progress.ts
/**
 * Counts for the progress strip above the list: what is open, what needs attention today, and
 * what was finished in the last seven days. Pure, so it can be tested in plain Node.
 */
import type { PromiseItem } from "../types";
import { countDoneSince, daysBefore, summarizeDue } from "./promises";

export interface PromiseProgress {
  open: number;
  overdue: number;
  dueToday: number;
  /** Overdue plus due today, open items only. */
  dueOrOverdue: number;
  /** Completed on or after six days before today, so the window is seven days including today. */
  doneThisWeek: number;
}

export function summarizeProgress(items: PromiseItem[], today: string): PromiseProgress {
  const due = summarizeDue(items, today);
  const overdue = due.overdue.length;
  const dueToday = due.dueToday.length;
  return {
    open: items.filter((item) => !item.completed).length,
    overdue,
    dueToday,
    dueOrOverdue: overdue + dueToday,
    doneThisWeek: countDoneSince(items, daysBefore(today, 6)),
  };
}
