// src/features/utilities/rss/lib/store.ts
/**
 * Per-user persistence for the RSS feed provider configuration. Each signed-in
 * user's list lives in their own folder (USER_DATA_DIR/<username>/rss-feeds.json)
 * through the shared user-data store, so one user never sees another user's feeds.
 * The username must always come from validateIdentity(), never from the client.
 */
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { RssFeedConfigSchema, type RssFeedConfig } from "../types";

const NAMESPACE = "rss-feeds";

/**
 * Reads one user's feed providers. Returns [] when the user has none. A saved file that is
 * not a list throws, so a later save cannot silently overwrite it with an empty list.
 */
export async function readFeeds(username: string): Promise<RssFeedConfig[]> {
  const parsed: unknown = await readUserData<unknown>(username, NAMESPACE, []);
  if (!Array.isArray(parsed)) throw new Error("RSS feed config is not a list.");
  return parsed.filter((entry): entry is RssFeedConfig => {
    const result = RssFeedConfigSchema.safeParse(entry);
    return result.success;
  });
}

/**
 * Runs read-change-write on one user's list under the file lock, so quick edits do not
 * overwrite each other. If `change` throws, nothing is written.
 */
export async function updateFeeds<T>(
  username: string,
  change: (feeds: RssFeedConfig[]) => { feeds: RssFeedConfig[]; result: T }
): Promise<T> {
  let result: T | undefined;
  await updateUserData<unknown>(username, NAMESPACE, [], async (stored) => {
    if (!Array.isArray(stored)) throw new Error("RSS feed config is not a list.");
    const current = stored.filter((entry): entry is RssFeedConfig => RssFeedConfigSchema.safeParse(entry).success);
    const next = change(current);
    result = next.result;
    return next.feeds;
  });
  return result as T;
}
