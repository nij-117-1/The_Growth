// src/features/learning/learning-tasks/lib/store.ts
/** Per-user storage for the Learning Tasks list and the generate draft. Server-only. */
import "server-only";
import { readUserData, updateUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { subjectStorageKey } from "@/features/master-subject/lib/storage-key";
import type { GenerateDraft, LearningTask } from "../types";
import { normalizeDraft, normalizeList } from "./learning-tasks";
import { listOf } from "./text";

const LIST_NAMESPACE = "learning-tasks";
const DRAFT_NAMESPACE = "learning-tasks-generator";

/** The saved tasks for the active master subject only. */
export async function readTaskList(username: string, scope: MasterSubjectScope): Promise<LearningTask[]> {
  return normalizeList(await readUserData<unknown>(username, LIST_NAMESPACE, [])).filter((task) => inMasterSubjectScope(task, scope));
}

/**
 * Locked read-modify-write of the active subject's list. `change` gets the saved tasks for this
 * subject, in saved order, and returns the next list for it. The whole cycle runs under the file
 * lock through updateUserData, so a concurrent save or add cannot be lost. Tasks under other
 * subjects are kept exactly as stored. New tasks are tagged with the active subject. A task that
 * exists under another subject is skipped.
 */
export async function updateTaskList(
  username: string,
  scope: MasterSubjectScope,
  change: (current: LearningTask[]) => LearningTask[],
): Promise<void> {
  const activeId = scope.activeId;
  if (!activeId) throw new Error("Choose a master subject first from the Learning page.");
  await updateUserData<unknown[]>(username, LIST_NAMESPACE, [], (stored) => {
    const storedTasks = listOf(stored).flatMap((raw) => normalizeList([raw]).map((task) => ({ raw, task })));

    const outside = storedTasks.filter(({ task }) => !inMasterSubjectScope(task, scope));
    const outsideIds = new Set(outside.map(({ task }) => task.id));
    const insideTasks = storedTasks.filter(({ task }) => inMasterSubjectScope(task, scope)).map(({ task }) => task);
    const insideTags = new Map(insideTasks.map((task) => [task.id, task.masterSubjectId]));

    const inside = normalizeList(change(insideTasks))
      .filter((task) => !outsideIds.has(task.id))
      .map((task) => ({
        ...task,
        masterSubjectId: insideTags.has(task.id) ? insideTags.get(task.id) : activeId,
      }));

    return [...outside.map(({ raw }) => raw), ...normalizeList(inside)];
  });
}

/** Replaces the active subject's saved list with `tasks`, under the file lock. */
export async function writeTaskList(username: string, tasks: LearningTask[], scope: MasterSubjectScope): Promise<void> {
  await updateTaskList(username, scope, () => tasks);
}

/** One draft per master subject. Namespaces cannot hold ":", so the key's separator becomes "-". */
function draftNamespace(scope: MasterSubjectScope): string {
  return subjectStorageKey(DRAFT_NAMESPACE, scope).replace(":", "-");
}

export async function readGenerateDraft(username: string, scope: MasterSubjectScope): Promise<GenerateDraft> {
  const draft = normalizeDraft(await readUserData<unknown>(username, draftNamespace(scope), null));
  return { form: draft.form, batch: draft.batch };
}

export async function writeGenerateDraft(username: string, draft: GenerateDraft, scope: MasterSubjectScope): Promise<void> {
  await writeUserData(username, draftNamespace(scope), normalizeDraft(draft));
}
