/**
 * Server-side feed loading: cache, guarded download, parse.
 */
import type { RssFeedConfig, RssFetchResult } from "../types";
import { getCachedFeed, setCachedFeed } from "./cache";
import { parseFeedXml } from "./rss-parser";
import { safeGet } from "./safe-get";

/** Downloads and parses a feed address without touching the cache. */
export async function loadFeed(url: string, feedId: string, feedName: string): Promise<RssFetchResult> {
  const document = await safeGet(url);
  return parseFeedXml(document.text, feedId, feedName, document.url);
}

/** Fetches a saved feed. `bypassCache` forces a live request (manual refresh). */
export async function fetchFeed(config: RssFeedConfig, bypassCache = false): Promise<RssFetchResult> {
  const cached = bypassCache ? undefined : getCachedFeed(config.url);
  const result = cached ?? (await loadFeed(config.url, config.id, config.name));
  if (!cached) setCachedFeed(config.url, result, config.refreshIntervalMinutes);
  // The cache is keyed by URL, so stamp the current id and name on every read.
  return {
    ...result,
    items: result.items.map((item) => ({ ...item, feedId: config.id, feedName: config.name })),
  };
}
