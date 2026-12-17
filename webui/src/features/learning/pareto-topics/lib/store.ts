// src/features/learning/pareto-topics/lib/store.ts
/**
 * Per-user saved 80/20 lists on the server (replaces the device-local document store).
 * Server-only: called from server components and server actions.
 */
import "server-only";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { ParetoList } from "../types";
import { PARETO_DEFAULTS, PARETO_LIST_NAMESPACE } from "../options";
import { toParetoList } from "./normalise";
import { listOf } from "./text";

function readLists(raw: unknown): ParetoList[] {
  const items = Array.isArray(raw) ? raw : [];
  return items.flatMap((item) => {
    const list = toParetoList(item, PARETO_DEFAULTS);
    return list ? [list] : [];
  });
}

/** Newest first. Only the active subject's lists. */
export async function loadParetoListsFor(username: string, scope: MasterSubjectScope): Promise<ParetoList[]> {
  const lists = readLists(await readUserData<unknown>(username, PARETO_LIST_NAMESPACE, [])).filter((list) =>
    inMasterSubjectScope(list, scope),
  );
  return lists.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function loadParetoListsForCurrentUser(): Promise<ParetoList[]> {
  const identity = await getCurrentIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return loadParetoListsFor(identity.username, scope);
}

/**
 * Read-modify-write on the active subject's lists. `change` receives and returns only that subject's lists.
 * Lists saved under other subjects are kept exactly as stored. New lists are tagged with the active subject.
 * A failed read throws, so saved lists are never overwritten.
 */
export async function changeParetoListsFor(
  username: string,
  scope: MasterSubjectScope,
  change: (lists: ParetoList[]) => ParetoList[],
): Promise<ParetoList[]> {
  if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page.");
  const saved = await updateUserData<unknown[]>(username, PARETO_LIST_NAMESPACE, [], (current) => {
    const rows = listOf(current).flatMap((raw) => readLists([raw]).map((list) => ({ raw, list })));
    const outside = rows.filter(({ list }) => !inMasterSubjectScope(list, scope));
    const outsideIds = new Set(outside.map(({ list }) => list.id));
    const inside = rows.filter(({ list }) => inMasterSubjectScope(list, scope)).map(({ list }) => list);
    const tags = new Map(inside.map((list) => [list.id, list.masterSubjectId]));

    const changed = change(inside)
      .filter((list) => !outsideIds.has(list.id))
      .map((list) => ({
        ...list,
        masterSubjectId: tags.has(list.id) ? tags.get(list.id) : scope.activeId ?? undefined,
      }));
    return [...outside.map(({ raw }) => raw), ...changed];
  });
  return readLists(saved).filter((list) => inMasterSubjectScope(list, scope));
}
