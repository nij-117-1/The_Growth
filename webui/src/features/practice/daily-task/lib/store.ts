/** Per-user Task of the Day state, one record per master subject. Server-only. */
import "server-only";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeState, type TaskState } from "./tasks";
import { findRecord, otherRecords } from "./scope-records";

const NAMESPACE = "daily-task";

export async function readState(username: string, scope: MasterSubjectScope): Promise<TaskState> {
  const stored = await readUserData<unknown>(username, NAMESPACE, []);
  return normalizeState(Array.isArray(stored) ? findRecord(stored, scope) : null);
}

/** Locked read-modify-write of the active subject's record. Other subjects are kept as stored. */
export async function updateState(username: string, scope: MasterSubjectScope, change: (current: TaskState) => TaskState): Promise<void> {
  const activeId = scope.activeId;
  if (!activeId) throw new Error("Choose a master subject first from the Learning page.");
  await updateUserData<unknown[]>(username, NAMESPACE, [], (stored) => {
    const list = Array.isArray(stored) ? stored : [];
    const next = change(normalizeState(findRecord(list, scope)));
    return [...otherRecords(list, scope), { masterSubjectId: activeId, ...next }];
  });
}
