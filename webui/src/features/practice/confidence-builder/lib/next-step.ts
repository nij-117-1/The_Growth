// src/features/practice/confidence-builder/lib/next-step.ts
/**
 * Picks the next task to suggest on the home page: the first task, in the most recently updated set,
 * that has no finished entry in the same area yet. Pure, so it is tested in plain Node.
 */
import type { ConfidenceEntry, ConfidenceSet, ConfidenceTask } from "../types";

export interface NextStep {
  set: ConfidenceSet;
  task: ConfidenceTask;
}

/** A finished task is matched by its area and its title, so the same title in another area counts as new. */
function keyOf(focus: string, title: string): string {
  return JSON.stringify([focus, title.trim()]);
}

export function nextStep(sets: ConfidenceSet[], entries: ConfidenceEntry[]): NextStep | null {
  const finished = new Set(entries.map((entry) => keyOf(entry.focus, entry.title)));
  const newestFirst = [...sets].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  for (const set of newestFirst) {
    const task = set.result.tasks.find((item) => !finished.has(keyOf(set.form.focus, item.title)));
    if (task) return { set, task };
  }
  return null;
}
