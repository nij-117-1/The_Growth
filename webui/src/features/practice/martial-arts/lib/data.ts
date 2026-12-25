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
 * Where coach progress lives: under the active subject when it already holds some (saved before the
 * coach worked without a subject), otherwise on its own, so no study subject is needed.
 */
export async function coachScope(username: string, scope: MasterSubjectScope): Promise<MasterSubjectScope> {
  if (!scope.activeId) return STANDALONE;
  const own = await readState(username, scope);
  return own.plan || Object.keys(own.progress).length ? scope : STANDALONE;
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
