// src/features/learning/topic-suggestions/lib/store.ts
/** Per-user saved topic list on the server. Server-only. */
import "server-only";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { SavedTopic } from "../types";
import { TOPIC_LIST_NAMESPACE } from "../options";
import { normalizeList } from "./normalize";
import { listOf } from "./text";

/** The saved topics for the active master subject only. */
export async function loadTopicsFor(username: string, scope: MasterSubjectScope): Promise<SavedTopic[]> {
  const topics = normalizeList(await readUserData<unknown>(username, TOPIC_LIST_NAMESPACE, []));
  return topics.filter((topic) => inMasterSubjectScope(topic, scope));
}

export async function loadTopicsForCurrentUser(): Promise<SavedTopic[]> {
  const identity = await getCurrentIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return loadTopicsFor(identity.username, scope);
}

/**
 * Read-modify-write on the active subject's list. `change` receives and returns only that subject's topics.
 * Topics saved under other subjects are kept exactly as stored. New topics are tagged with the active subject.
 * A failed read throws, so the list is never overwritten.
 */
export async function changeTopicsFor(
  username: string,
  scope: MasterSubjectScope,
  change: (topics: SavedTopic[]) => SavedTopic[],
): Promise<SavedTopic[]> {
  if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page.");
  const saved = await updateUserData<unknown[]>(username, TOPIC_LIST_NAMESPACE, [], (current) => {
    const rows = listOf(current).flatMap((raw) => normalizeList([raw]).map((topic) => ({ raw, topic })));
    const outside = rows.filter(({ topic }) => !inMasterSubjectScope(topic, scope));
    const outsideIds = new Set(outside.map(({ topic }) => topic.id));
    const inside = rows.filter(({ topic }) => inMasterSubjectScope(topic, scope)).map(({ topic }) => topic);
    const tags = new Map(inside.map((topic) => [topic.id, topic.masterSubjectId]));

    const changed = change(inside)
      .filter((topic) => !outsideIds.has(topic.id))
      .map((topic) => ({
        ...topic,
        masterSubjectId: tags.has(topic.id) ? tags.get(topic.id) : scope.activeId ?? undefined,
      }));
    return [...outside.map(({ raw }) => raw), ...normalizeList(changed)];
  });
  return normalizeList(saved).filter((topic) => inMasterSubjectScope(topic, scope));
}
