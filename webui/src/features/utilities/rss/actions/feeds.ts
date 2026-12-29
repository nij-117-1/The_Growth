/**
 * Server Actions for managing RSS feed providers.
 * All mutations require an identity, validate input with Zod, and persist to
 * the server JSON store. Failures come back as values.
 */
"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import {
  RssFeedInputSchema,
  RssFeedPatchSchema,
  type RssActionResult,
  type RssFeedConfig,
  type RssFeedInput,
} from "../types";
import { readFeeds, updateFeeds } from "../lib/store";
import { invalidateFeed } from "../lib/cache";
import { toResult } from "../lib/action-result";
import { FeedError } from "../lib/safe-get";

/** Returns every configured feed provider (enabled or not). */
export async function listFeedsAction(): Promise<RssActionResult<RssFeedConfig[]>> {
  const { username } = await validateIdentity();
  return toResult(() => readFeeds(username));
}

/** Creates a new feed provider from validated input. */
export async function createFeedAction(input: RssFeedInput): Promise<RssActionResult<RssFeedConfig>> {
  const { username } = await validateIdentity();
  return toResult(async () => {
    const parsed = RssFeedInputSchema.safeParse(input);
    if (!parsed.success) throw new FeedError(parsed.error.issues[0].message);
    const now = new Date().toISOString();
    const config: RssFeedConfig = { ...parsed.data, id: randomUUID(), createdAt: now, updatedAt: now };
    await updateFeeds(username, (feeds) => {
      if (feeds.some((feed) => feed.url === config.url)) throw new FeedError("You already follow this feed.");
      return { feeds: [...feeds, config], result: undefined };
    });
    revalidatePath("/general/rss");
    return config;
  });
}

/** Updates an existing feed provider by id. */
export async function updateFeedAction(
  id: string,
  input: Partial<RssFeedInput>
): Promise<RssActionResult<RssFeedConfig>> {
  const { username } = await validateIdentity();
  return toResult(async () => {
    const parsed = RssFeedPatchSchema.safeParse(input);
    if (!parsed.success) throw new FeedError(parsed.error.issues[0].message);
    const updated = await updateFeeds(username, (feeds) => {
      const previous = feeds.find((feed) => feed.id === id);
      if (!previous) throw new FeedError("This feed no longer exists. Reload the page.");
      const next: RssFeedConfig = { ...previous, ...parsed.data, id, updatedAt: new Date().toISOString() };
      if (next.url !== previous.url) invalidateFeed(previous.url);
      return { feeds: feeds.map((feed) => (feed.id === id ? next : feed)), result: next };
    });
    revalidatePath("/general/rss");
    return updated;
  });
}

/** Deletes a feed provider and its cached items. */
export async function deleteFeedAction(id: string): Promise<RssActionResult<null>> {
  const { username } = await validateIdentity();
  return toResult(async () => {
    await updateFeeds(username, (feeds) => {
      const target = feeds.find((feed) => feed.id === id);
      if (target) invalidateFeed(target.url);
      return { feeds: feeds.filter((feed) => feed.id !== id), result: undefined };
    });
    revalidatePath("/general/rss");
    return null;
  });
}
