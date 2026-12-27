import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";

/**
 * Keeps the Margin documents that belong to the active master subject. A document uploaded under
 * another subject does not show here. Untagged documents belong to the learner's oldest subject.
 */
export function docsInSubject<T extends { masterSubjectId?: string | null }>(docs: readonly T[], scope: MasterSubjectScope): T[] {
  return docs.filter((doc) => inMasterSubjectScope(doc, scope));
}
