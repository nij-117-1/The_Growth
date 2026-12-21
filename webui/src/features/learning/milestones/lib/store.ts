// src/features/learning/milestones/lib/store.ts
/** Per-user storage for milestones, tagged with the master subject. Server-only. */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { Milestone } from "../types";
import { normalizeMilestone, normalizeList, sortMilestones } from "./milestones";

const NAMESPACE = "milestones";

/** The active subject's milestones, in ladder order. */
export async function readMilestones(username: string, scope: MasterSubjectScope): Promise<Milestone[]> {
  const stored = await readUserData<unknown>(username, NAMESPACE, []);
  return sortMilestones(normalizeList(stored).filter((m) => inMasterSubjectScope(m, scope)));
}

/**
 * Locked read-modify-write of the active subject's milestones. `change` gets them in ladder order
 * and returns the next list. Records under other subjects (and records this code cannot read) are
 * kept exactly as stored. Nothing is written if `change` throws. Returns the saved list.
 */
export async function updateMilestones(
  username: string,
  scope: MasterSubjectScope,
  change: (current: Milestone[]) => Milestone[],
): Promise<Milestone[]> {
  const activeId = scope.activeId;
  if (!activeId) throw new Error("Choose a master subject first from the Learning page.");
  let saved: Milestone[] = [];
  await updateUserData<unknown[]>(username, NAMESPACE, [], (stored) => {
    const rows = (Array.isArray(stored) ? stored : []).map((raw) => ({ raw, milestone: normalizeMilestone(raw) }));
    const inside = rows.flatMap((r) => (r.milestone && inMasterSubjectScope(r.milestone, scope) ? [r.milestone] : []));
    const outside = rows.filter((r) => !(r.milestone && inMasterSubjectScope(r.milestone, scope)));
    const outsideIds = new Set(outside.flatMap((r) => (r.milestone ? [r.milestone.id] : [])));
    saved = sortMilestones(
      change(sortMilestones(inside))
        .filter((m) => !outsideIds.has(m.id))
        .map((m) => ({ ...m, masterSubjectId: m.masterSubjectId ?? activeId })),
    );
    return [...outside.map((r) => r.raw), ...saved];
  });
  return saved;
}
