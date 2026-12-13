// src/features/learning/pareto-topics/lib/store.ts
/**
 * Per-user saved 80/20 lists on the server (replaces the device-local document store).
 * Server-only: called from server components and server actions.
 */
import "server-only";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { ParetoList } from "../types";
import { PARETO_DEFAULTS, PARETO_LIST_NAMESPACE } from "../options";
import { toParetoList } from "./normalise";

function readLists(raw: unknown): ParetoList[] {
  const items = Array.isArray(raw) ? raw : [];
  return items.flatMap((item) => {
    const list = toParetoList(item, PARETO_DEFAULTS);
    return list ? [list] : [];
  });
}

/** Newest first. */
export async function loadParetoListsFor(username: string): Promise<ParetoList[]> {
  const lists = readLists(await readUserData<unknown>(username, PARETO_LIST_NAMESPACE, []));
  return lists.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function loadParetoListsForCurrentUser(): Promise<ParetoList[]> {
  const identity = await getCurrentIdentity();
  return loadParetoListsFor(identity.username);
}

/** Read-modify-write on the saved lists. A failed read throws, so saved lists are never overwritten. */
export async function changeParetoListsFor(
  username: string,
  change: (lists: ParetoList[]) => ParetoList[],
): Promise<ParetoList[]> {
  return updateUserData<ParetoList[]>(username, PARETO_LIST_NAMESPACE, [], (current) => change(readLists(current)));
}
