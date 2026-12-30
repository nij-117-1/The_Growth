/**
 * Pure rules for which stories a user sees and how one story is changed. No I/O here, so the
 * skill rule and the error paths can be tested in plain Node. store.ts does the locked read and write.
 */
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { StoryThread } from "../types";

/** The stories under the active skill, newest first. Stories of other skills are left out. */
export function visibleThreads(threads: readonly StoryThread[], scope: MasterSubjectScope): StoryThread[] {
  return threads.filter((t) => inMasterSubjectScope(t, scope)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** Stories whose review date has come, most overdue first. */
export function dueThreads(threads: readonly StoryThread[], asOf: number): StoryThread[] {
  return threads
    .filter((t) => Date.parse(t.dueAt) <= asOf)
    .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
}

export const THREAD_TABS = ["story", "crux", "dots", "recall"] as const;
export type ThreadTab = (typeof THREAD_TABS)[number];

/** Reads `?tab=` from a link. Anything unknown opens the story itself. */
export function parseThreadTab(value: string | string[] | undefined): ThreadTab {
  const first = Array.isArray(value) ? value[0] : value;
  return (THREAD_TABS as readonly string[]).includes(first ?? "") ? (first as ThreadTab) : "story";
}

/**
 * Applies `change` to one story that is under the active skill. Returning null from `change`
 * deletes it. A story from another skill cannot be changed, even with its id.
 */
export function applyThreadChange(
  threads: readonly StoryThread[],
  id: string,
  scope: MasterSubjectScope,
  change: (current: StoryThread) => StoryThread | null,
): { threads: StoryThread[]; saved: StoryThread | null } {
  const current = threads.find((t) => t.id === id && inMasterSubjectScope(t, scope));
  if (!current) throw new Error("That story no longer exists.");
  const saved = change(current);
  return { threads: threads.flatMap((t) => (t !== current ? [t] : saved ? [saved] : [])), saved };
}
