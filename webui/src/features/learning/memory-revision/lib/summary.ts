// src/features/learning/memory-revision/lib/summary.ts
/**
 * Memory Revision summary for the Progress Hub.
 *
 *   getMemorySummary(username, scope, asOf) -> MemorySummary
 *
 * `username` must come from validateIdentity() and `scope` from getMasterSubjectScope() in the
 * caller's Server Action. `asOf` is the caller's clock (Date or epoch ms), so server and client agree.
 * Fields are documented on MemorySummary in summary-core.ts. The shape is stable: new fields
 * may be added, none are renamed or removed. The store is only read, never written.
 */
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { listSets } from "./db";
import { computeMemorySummary, type MemorySummary } from "./summary-core";

export type { MemorySummary } from "./summary-core";

export async function getMemorySummary(username: string, scope: MasterSubjectScope, asOf: Date | number): Promise<MemorySummary> {
  const sets = await listSets(username, scope);
  return computeMemorySummary(sets, asOf);
}
