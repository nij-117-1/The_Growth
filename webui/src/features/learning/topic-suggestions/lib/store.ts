// src/features/learning/topic-suggestions/lib/store.ts
/** Per-user saved topic list on the server. Server-only. */
import "server-only";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { SavedTopic } from "../types";
import { TOPIC_LIST_NAMESPACE } from "../options";
import { normalizeList } from "./normalize";

export async function loadTopicsFor(username: string): Promise<SavedTopic[]> {
  return normalizeList(await readUserData<unknown>(username, TOPIC_LIST_NAMESPACE, []));
}

export async function loadTopicsForCurrentUser(): Promise<SavedTopic[]> {
  const identity = await getCurrentIdentity();
  return loadTopicsFor(identity.username);
}

/** Read-modify-write on the saved list. A failed read throws, so the list is never overwritten. */
export async function changeTopicsFor(
  username: string,
  change: (topics: SavedTopic[]) => SavedTopic[],
): Promise<SavedTopic[]> {
  return updateUserData<SavedTopic[]>(username, TOPIC_LIST_NAMESPACE, [], (current) =>
    change(normalizeList(current)),
  );
}
