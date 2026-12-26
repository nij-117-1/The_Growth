/** The part of the activity log that belongs to one skill. Pure. */
import type { ActivityEntry } from "../../activity-log/types";
import { inMasterSubjectScope } from "../../master-subject/lib/scope";

/** Entries tagged with this skill. Untagged (older) entries count for the first skill, as elsewhere. */
export function skillEntries(log: readonly ActivityEntry[], subjectId: string, legacyId: string | null): ActivityEntry[] {
  const scope = { activeId: subjectId, legacyId };
  return log.filter((entry) => inMasterSubjectScope(entry, scope));
}
