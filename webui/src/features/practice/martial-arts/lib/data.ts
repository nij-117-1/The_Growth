/** Server-only: builds the data the page needs for the signed-in user's active master subject. */
import "server-only";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { resolveToday } from "../../practice-log/lib/data";
import type { MartialArtsData } from "../types";
import { BOXING } from "./curriculum";
import { buildTechniqueViews } from "./progress";
import { readState } from "./store";

export async function loadMartialArtsData(username: string, clientToday?: unknown): Promise<MartialArtsData> {
  const today = resolveToday(clientToday);
  const scope = await getMasterSubjectScope(username);
  const state = scope.activeId ? await readState(username, scope) : { progress: {}, plan: null };
  return {
    subject: scope.subject ? { id: scope.subject.id, name: scope.subject.name, kind: scope.subject.kind } : null,
    today,
    curriculum: { title: BOXING.title, stages: BOXING.stages },
    techniques: buildTechniqueViews(BOXING, state.progress),
    plan: state.plan?.date === today ? state.plan : null,
  };
}
