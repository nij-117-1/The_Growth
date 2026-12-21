// src/features/learning/milestones/lib/summary.ts
/**
 * Stable summary for the Progress Hub. Server-only.
 *
 *   getMilestonesSummary(username, scope): Promise<MilestonesSummary>
 *
 *   MilestonesSummary = {
 *     total: number;                    // milestones under the active master subject
 *     achieved: number;                 // status "achieved"
 *     inProgress: number;               // status "working"
 *     nextMilestoneTitle: string | null; // first milestone in ladder order not yet achieved
 *     lastAchievedAt: string | null;    // ISO time of the latest achievement
 *     evidenceCount: number;            // evidence items across all those milestones
 *   }
 *
 * `scope` comes from getMasterSubjectScope(username). With no active subject every count is 0
 * and both nullable fields are null. The caller supplies `username` from validateIdentity().
 * Do not rename or remove fields; add new ones only.
 */
import "server-only";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { computeSummary, type MilestonesSummary } from "./milestones";
import { readMilestones } from "./store";

export type { MilestonesSummary };

export async function getMilestonesSummary(username: string, scope: MasterSubjectScope): Promise<MilestonesSummary> {
  return computeSummary(await readMilestones(username, scope));
}
