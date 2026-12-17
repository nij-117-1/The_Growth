// src/features/learning/learning-tasks/lib/store.ts
/** Per-user storage for the Learning Tasks list and the generate draft. Server-only. */
import "server-only";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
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
 * Saves the active subject's list. Tasks under other subjects are kept exactly as stored.
 * New tasks are tagged with the active subject. A task that exists under another subject is skipped.
 */
export async function writeTaskList(username: string, tasks: LearningTask[], scope: MasterSubjectScope): Promise<void> {
  if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page.");
  const stored = listOf(await readUserData<unknown>(username, LIST_NAMESPACE, []));
  const storedTasks = stored.flatMap((raw) => normalizeList([raw]).map((task) => ({ raw, task })));

  const outside = storedTasks.filter(({ task }) => !inMasterSubjectScope(task, scope));
  const outsideIds = new Set(outside.map(({ task }) => task.id));
  const insideTags = new Map(
    storedTasks.filter(({ task }) => inMasterSubjectScope(task, scope)).map(({ task }) => [task.id, task.masterSubjectId]),
  );

  const inside = normalizeList(tasks)
    .filter((task) => !outsideIds.has(task.id))
    .map((task) => ({
      ...task,
      masterSubjectId: insideTags.has(task.id) ? insideTags.get(task.id) : scope.activeId ?? undefined,
    }));

  await writeUserData(username, LIST_NAMESPACE, [...outside.map(({ raw }) => raw), ...normalizeList(inside)]);
}

export async function readGenerateDraft(username: string): Promise<GenerateDraft> {
  const draft = normalizeDraft(await readUserData<unknown>(username, DRAFT_NAMESPACE, null));
  return { form: draft.form, batch: draft.batch };
}

export async function writeGenerateDraft(username: string, draft: GenerateDraft): Promise<void> {
  await writeUserData(username, DRAFT_NAMESPACE, normalizeDraft(draft));
}
