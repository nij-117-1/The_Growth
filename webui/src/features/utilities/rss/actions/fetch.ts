/**
 * Server Actions for fetching feed content.
 * fetch* serves cached results when fresh; refresh* forces a live request;
 * fetchFeedUrlAction previews a candidate address before it is saved.
 */
"use server";

import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import type { RssActionResult, RssFeedConfig, RssFetchResult } from "../types";
import { readFeeds } from "../lib/store";
import { fetchFeed, loadFeed } from "../lib/fetch-feed";
import { toResult } from "../lib/action-result";
import { FeedError } from "../lib/safe-get";

/** Upper bound on the merged stream sent to the browser. */
const MAX_MERGED = 500;

async function requireFeed(username: string, id: string): Promise<RssFeedConfig> {
  const feed = (await readFeeds(username)).find((item) => item.id === id);
  if (!feed) throw new FeedError("This feed no longer exists. Reload the page.");
  return feed;
}

async function fetchMerged(username: string, bypassCache: boolean): Promise<RssFetchResult> {
  const enabled = (await readFeeds(username)).filter((feed) => feed.enabled);
  const failed: string[] = [];
  const results = await Promise.all(
    enabled.map(async (feed) => {
      try {
        return await fetchFeed(feed, bypassCache);
      } catch (error) {
        console.error("[RSS] Skipping failed feed:", feed.name, error);
        failed.push(feed.name);
        return null;
      }
    })
  );
  const valid = results.filter((result): result is RssFetchResult => result !== null);
  if (enabled.length > 0 && valid.length === 0) {
    throw new FeedError("None of your feeds could be loaded. Check your connection, then Refresh.");
  }
  const items = valid
    .flatMap((result) => result.items)
    .sort((a, b) => b.pubDate.localeCompare(a.pubDate))
    .slice(0, MAX_MERGED);
  return {
    source: { title: "All feeds", link: "", description: "Merged stream of enabled providers." },
    items,
    fetchedAt: new Date().toISOString(),
    fromCache: valid.every((result) => result.fromCache),
    failed,
  };
}

/** Fetches a single feed by id, serving from the TTL cache when possible. */
export async function fetchFeedAction(id: string): Promise<RssActionResult<RssFetchResult>> {
  const { username } = await validateIdentity();
  return toResult(async () => fetchFeed(await requireFeed(username, id)));
}

/** Forces a live refetch of a single feed. A failure keeps the cached copy. */
export async function refreshFeedAction(id: string): Promise<RssActionResult<RssFetchResult>> {
  const { username } = await validateIdentity();
  return toResult(async () => fetchFeed(await requireFeed(username, id), true));
}

/** Fetches and merges items from every enabled feed. */
export async function fetchAllFeedsAction(): Promise<RssActionResult<RssFetchResult>> {
  const { username } = await validateIdentity();
  return toResult(() => fetchMerged(username, false));
}

/** Forces a live refetch of every enabled feed, then returns the merged stream. */
export async function refreshAllFeedsAction(): Promise<RssActionResult<RssFetchResult>> {
  const { username } = await validateIdentity();
  return toResult(() => fetchMerged(username, true));
}

/** Loads a raw address (form preview) without saving or caching anything. */
export async function fetchFeedUrlAction(url: string): Promise<RssActionResult<RssFetchResult>> {
  await validateIdentity();
  return toResult(async () => {
    const parsed = z.url().safeParse(url);
    if (!parsed.success) throw new FeedError("Enter a full address, starting with https://");
    return loadFeed(parsed.data, "preview", "Preview");
  });
}
