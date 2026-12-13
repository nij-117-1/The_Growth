// src/features/learning/learning-tasks/lib/store.ts
/** Per-user storage for the Learning Tasks list and the generate draft. Server-only. */
import "server-only";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import type { GenerateDraft, LearningTask } from "../types";
import { normalizeDraft, normalizeList } from "./learning-tasks";

const LIST_NAMESPACE = "learning-tasks";
const DRAFT_NAMESPACE = "learning-tasks-generator";

export async function readTaskList(username: string): Promise<LearningTask[]> {
  return normalizeList(await readUserData<unknown>(username, LIST_NAMESPACE, []));
}

export async function writeTaskList(username: string, tasks: LearningTask[]): Promise<void> {
  await writeUserData(username, LIST_NAMESPACE, normalizeList(tasks));
}

export async function readGenerateDraft(username: string): Promise<GenerateDraft> {
  const draft = normalizeDraft(await readUserData<unknown>(username, DRAFT_NAMESPACE, null));
  return { form: draft.form, batch: draft.batch };
}

export async function writeGenerateDraft(username: string, draft: GenerateDraft): Promise<void> {
  await writeUserData(username, DRAFT_NAMESPACE, normalizeDraft(draft));
}
