/** Per-user Task of the Day state, one record per master subject. Server-only. */
import "server-only";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeState, type TaskState } from "./tasks";

const NAMESPACE = "daily-task";

function belongs(raw: unknown, scope: MasterSubjectScope): boolean {
  if (!raw || typeof raw !== "object") return false;
  const tag = (raw as Record<string, unknown>).masterSubjectId;
  return inMasterSubjectScope({ masterSubjectId: typeof tag === "string" ? tag : null }, scope);
}

export async function readState(username: string, scope: MasterSubjectScope): Promise<TaskState> {
  const stored = await readUserData<unknown>(username, NAMESPACE, []);
  return normalizeState(Array.isArray(stored) ? stored.find((raw) => belongs(raw, scope)) : null);
}

/** Locked read-modify-write of the active subject's record. Other subjects are kept as stored. */
export async function updateState(username: string, scope: MasterSubjectScope, change: (current: TaskState) => TaskState): Promise<void> {
  const activeId = scope.activeId;
  if (!activeId) throw new Error("Choose a master subject first from the Learning page.");
  await updateUserData<unknown[]>(username, NAMESPACE, [], (stored) => {
    const list = Array.isArray(stored) ? stored : [];
    const next = change(normalizeState(list.find((raw) => belongs(raw, scope))));
    return [...list.filter((raw) => !belongs(raw, scope)), { masterSubjectId: activeId, ...next }];
  });
}
