/** Per-user storage for the people tools. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import {
  HISTORY_ITEMS, MAX_ITEMS, promiseSchema, savedTalkSchema, storedPlanSchema, validItems,
  type History, type HistoryKind, type Plan, type Promised, type SavedTalk,
} from "./model";

function listStore<T>(namespace: string, clean: (stored: unknown) => T[]) {
  return {
    read: async (username: string): Promise<T[]> => clean(await readUserData<unknown>(username, namespace, [])),
    update: async (username: string, change: (list: T[]) => T[]): Promise<void> => {
      await updateUserData<unknown>(username, namespace, [], (stored) => change(clean(stored)).slice(0, MAX_ITEMS));
    },
  };
}

export const plans = listStore<Plan>("people.plans", (stored) => validItems(storedPlanSchema, stored));
export const talks = listStore<SavedTalk>("people.talks", (stored) => validItems(savedTalkSchema, stored));
export const promises = listStore<Promised>("people.promises", (stored) => validItems(promiseSchema, stored));

function cleanHistory(kind: HistoryKind, stored: unknown): History<{ id: string }> {
  const raw = stored as Partial<History> | null;
  return { on: raw?.on === true, items: validItems(HISTORY_ITEMS[kind], raw?.items) };
}

export async function readHistory(username: string, kind: HistoryKind) {
  return cleanHistory(kind, await readUserData<unknown>(username, `people.history.${kind}`, null));
}

export async function updateHistory(username: string, kind: HistoryKind, change: (history: History<{ id: string }>) => History<{ id: string }>) {
  const next = await updateUserData<unknown>(username, `people.history.${kind}`, null, (stored) => change(cleanHistory(kind, stored)));
  return next as History<{ id: string }>;
}
