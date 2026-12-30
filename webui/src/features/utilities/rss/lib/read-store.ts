// src/features/utilities/rss/lib/read-store.ts
/**
 * Per-user storage for which RSS articles have been read. Lives in the user's
 * own folder (USER_DATA_DIR/<username>/rss-read.json) through the shared
 * user-data store. The username must always come from validateIdentity().
 */
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { addReadKeys, normalizeReadKeys } from "./read-state";

const NAMESPACE = "rss-read";

/** Returns the keys of articles this user has read (oldest first). */
export async function readReadKeys(username: string): Promise<string[]> {
  const stored: unknown = await readUserData<unknown>(username, NAMESPACE, []);
  return normalizeReadKeys(stored);
}

/** Adds keys to this user's read list under the file lock. */
export async function recordReadKeys(username: string, keys: string[]): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, [], (stored) =>
    addReadKeys(normalizeReadKeys(stored), keys)
  );
}
