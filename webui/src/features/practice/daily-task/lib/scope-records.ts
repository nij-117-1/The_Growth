/** Pure rules for picking one subject's Task of the Day record from the stored list. No server imports. */
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";

/** True when a stored entry is an object tagged for a subject that the scope covers. */
export function belongs(raw: unknown, scope: MasterSubjectScope): boolean {
  if (!raw || typeof raw !== "object") return false;
  const tag = (raw as Record<string, unknown>).masterSubjectId;
  return inMasterSubjectScope({ masterSubjectId: typeof tag === "string" ? tag : null }, scope);
}

/** The active subject's entry, or undefined when it has none yet. */
export function findRecord(list: readonly unknown[], scope: MasterSubjectScope): unknown {
  return list.find((raw) => belongs(raw, scope));
}

/** Every entry except the active subject's. Other subjects are kept exactly as stored. */
export function otherRecords(list: readonly unknown[], scope: MasterSubjectScope): unknown[] {
  return list.filter((raw) => !belongs(raw, scope));
}
