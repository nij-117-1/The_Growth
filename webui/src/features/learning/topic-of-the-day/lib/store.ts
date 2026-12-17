/**
 * Per-user topic library on the server (replaces the device-local document store).
 * Only the active master subject's broader topics and topics are read or changed here.
 * Server-only: called from server components and server actions.
 */
import "server-only";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { TopicLibrary } from "../types";
import { TOPIC_LIBRARY_NAMESPACE } from "../options";
import { EMPTY_TOPIC_LIBRARY, keepOutOfScope, sanitizeLibrary, scopeLibrary } from "./library";

export const NO_MASTER_SUBJECT_MESSAGE = "Choose a master subject first from the Learning page.";

/** The active master subject's id. Throws when none is chosen, so nothing is saved without a tag. */
export async function requireActiveSubjectId(username: string): Promise<string> {
  const scope = await getMasterSubjectScope(username);
  if (!scope.activeId) throw new Error(NO_MASTER_SUBJECT_MESSAGE);
  return scope.activeId;
}

/** The library for the active master subject only. */
export async function loadTopicLibraryFor(username: string): Promise<TopicLibrary> {
  const scope = await getMasterSubjectScope(username);
  return scopeLibrary(sanitizeLibrary(await readUserData<unknown>(username, TOPIC_LIBRARY_NAMESPACE, null)), scope);
}

export async function loadTopicLibraryForCurrentUser(): Promise<TopicLibrary> {
  const identity = await getCurrentIdentity();
  return loadTopicLibraryFor(identity.username);
}

/**
 * Reads the latest library, applies one change to the active subject's records, and saves it.
 * The change only sees (and can only alter) the active subject's records. Other subjects' records
 * are kept as they are. A failed read throws instead of falling back to an empty library, so saved
 * topics are never overwritten by mistake.
 */
export async function changeTopicLibraryFor(
  username: string,
  change: (visible: TopicLibrary, scope: MasterSubjectScope) => TopicLibrary,
): Promise<TopicLibrary> {
  const scope = await getMasterSubjectScope(username);
  const saved = await updateUserData<TopicLibrary>(username, TOPIC_LIBRARY_NAMESPACE, EMPTY_TOPIC_LIBRARY, (current) => {
    const full = sanitizeLibrary(current);
    return keepOutOfScope(full, change(scopeLibrary(full, scope), scope), scope);
  });
  return scopeLibrary(saved, scope);
}
