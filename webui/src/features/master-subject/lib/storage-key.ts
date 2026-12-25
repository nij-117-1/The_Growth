// src/features/master-subject/lib/storage-key.ts
/**
 * Client-safe key for data kept per master subject (localStorage, user-data namespaces).
 * The oldest subject keeps the plain key, so data saved before this existed stays with it.
 */
import type { MasterSubjectScope } from "./scope";

export function subjectStorageKey(base: string, scope: MasterSubjectScope): string {
  const { activeId, legacyId } = scope;
  return activeId === null || activeId === legacyId ? base : `${base}:${activeId}`;
}
