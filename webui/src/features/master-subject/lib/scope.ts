// src/features/master-subject/lib/scope.ts
/**
 * Client-safe rules for tagging saved records with a master subject.
 *
 * A record stores `masterSubjectId` when it is created. Records saved before master subjects
 * existed have no tag. They belong to the learner's oldest subject, so nothing disappears.
 */

export interface MasterSubjectScope {
  /** The subject in use, or null when none is active. */
  activeId: string | null;
  /** The oldest subject. Untagged (legacy) records are treated as belonging to it. */
  legacyId: string | null;
}

/** The subject a record belongs to. Null when it is untagged and the learner has no subjects. */
export function recordSubjectId(record: { masterSubjectId?: string | null }, legacyId: string | null): string | null {
  return record.masterSubjectId || legacyId;
}

/** True when a record should appear under the active subject. */
export function inMasterSubjectScope(
  record: { masterSubjectId?: string | null },
  scope: MasterSubjectScope,
): boolean {
  return scope.activeId !== null && recordSubjectId(record, scope.legacyId) === scope.activeId;
}
