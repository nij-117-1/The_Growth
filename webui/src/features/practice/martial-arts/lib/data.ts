/** Server-only: builds the data the page needs for the signed-in user's active master subject. */
import "server-only";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { resolveToday } from "../../practice-log/lib/data";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { MartialArtsData } from "../types";
import { BOXING } from "./curriculum";
import { buildTechniqueViews } from "./progress";
import { readState } from "./store";

/** Coach progress saved without a master subject. */
const STANDALONE: MasterSubjectScope = { activeId: "boxing-coach", legacyId: null };

/**
 * Where coach progress lives. Without a subject it uses the shared standalone record. The oldest
 * subject owns that record (untagged data from before subjects existed belongs to it). Every other
 * subject keeps its own record, so progress never shows under a different subject.
 */
export async function coachScope(username: string, scope: MasterSubjectScope): Promise<MasterSubjectScope> {
  void username;
  if (!scope.activeId) return STANDALONE;
  return scope.activeId === scope.legacyId ? STANDALONE : scope;
}

export async function loadMartialArtsData(username: string, clientToday?: unknown): Promise<MartialArtsData> {
  const today = resolveToday(clientToday);
  const scope = await getMasterSubjectScope(username);
  const state = await readState(username, await coachScope(username, scope));
  return {
    subject: scope.subject ? { id: scope.subject.id, name: scope.subject.name, kind: scope.subject.kind } : null,
    today,
    curriculum: { title: BOXING.title, stages: BOXING.stages },
    techniques: buildTechniqueViews(BOXING, state.progress),
    plan: state.plan?.date === today ? state.plan : null,
  };
}
