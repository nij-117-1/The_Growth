/** Per-user solo coach state (progress and latest plan), one record per master subject. Server-only. */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { SessionPlan } from "../types";
import { normalizePlan } from "./plan";
import { normalizeProgress, type ProgressMap } from "./progress";

const NAMESPACE = "martial-arts";

export interface MartialArtsState {
  progress: ProgressMap;
  plan: SessionPlan | null;
}

function toState(raw: unknown): MartialArtsState {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return { progress: normalizeProgress(r.progress), plan: normalizePlan(r.plan) };
}

function belongs(raw: unknown, scope: MasterSubjectScope): boolean {
  if (!raw || typeof raw !== "object") return false;
  const tag = (raw as Record<string, unknown>).masterSubjectId;
  return inMasterSubjectScope({ masterSubjectId: typeof tag === "string" ? tag : null }, scope);
}

export async function readState(username: string, scope: MasterSubjectScope): Promise<MartialArtsState> {
  const stored = await readUserData<unknown>(username, NAMESPACE, []);
  return toState(Array.isArray(stored) ? stored.find((raw) => belongs(raw, scope)) : null);
}

/**
 * Locked read-modify-write of the active subject's record. Records of other subjects are kept
 * exactly as stored. If `change` throws, nothing is written.
 */
export async function updateState(
  username: string,
  scope: MasterSubjectScope,
  change: (current: MartialArtsState) => MartialArtsState,
): Promise<void> {
  const activeId = scope.activeId;
  if (!activeId) throw new Error("Choose a master subject first from the Learning page.");
  await updateUserData<unknown[]>(username, NAMESPACE, [], (stored) => {
    const list = Array.isArray(stored) ? stored : [];
    const next = change(toState(list.find((raw) => belongs(raw, scope))));
    return [...list.filter((raw) => !belongs(raw, scope)), { masterSubjectId: activeId, ...next }];
  });
}
