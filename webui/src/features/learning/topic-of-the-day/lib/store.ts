// src/features/learning/topic-of-the-day/lib/store.ts
/**
 * Per-user topic library on the server (replaces the device-local document store).
 * Server-only: called from server components and server actions.
 */
import "server-only";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { TopicLibrary } from "../types";
import { TOPIC_LIBRARY_NAMESPACE } from "../options";
import { EMPTY_TOPIC_LIBRARY, sanitizeLibrary } from "./library";

export async function loadTopicLibraryFor(username: string): Promise<TopicLibrary> {
  return sanitizeLibrary(await readUserData<unknown>(username, TOPIC_LIBRARY_NAMESPACE, null));
}

export async function loadTopicLibraryForCurrentUser(): Promise<TopicLibrary> {
  const identity = await getCurrentIdentity();
  return loadTopicLibraryFor(identity.username);
}

/**
 * Reads the latest library, applies one change, and saves it. A failed read throws instead of
 * falling back to an empty library, so saved topics are never overwritten by mistake.
 */
export async function changeTopicLibraryFor(
  username: string,
  change: (library: TopicLibrary) => TopicLibrary,
): Promise<TopicLibrary> {
  return updateUserData<TopicLibrary>(username, TOPIC_LIBRARY_NAMESPACE, EMPTY_TOPIC_LIBRARY, (current) =>
    change(sanitizeLibrary(current)),
  );
}
