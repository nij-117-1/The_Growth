/**
 * Server Action for read tracking in the RSS Viewer: reads this user's saved list.
 * Saving goes through the route at app/(authenticated)/general/rss/read, so it can
 * be sent with keepalive. The owner always comes from validateIdentity().
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import type { RssActionResult } from "../types";
import { toResult } from "../lib/action-result";
import { readReadKeys } from "../lib/read-store";

/** Returns the keys of articles this user has read. */
export async function listReadKeysAction(): Promise<RssActionResult<string[]>> {
  const { username } = await validateIdentity();
  return toResult(() => readReadKeys(username));
}
