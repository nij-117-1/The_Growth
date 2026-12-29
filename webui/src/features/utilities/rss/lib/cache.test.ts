/**
 * Tests for the in-memory feed cache: stored results come back marked as cached, entries can be
 * dropped one at a time or all at once, and an unknown address is a miss. Uses a long TTL so no
 * test depends on the clock. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/utilities/rss/lib/cache.test.ts
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import type { RssFetchResult } from "../types";
import { clearFeedCache, getCachedFeed, invalidateFeed, setCachedFeed } from "./cache";

const URL_A = "https://a.example.com/feed.xml";
const URL_B = "https://b.example.com/feed.xml";

function result(title: string): RssFetchResult {
  return {
    source: { title, link: "", description: "" },
    items: [],
    fetchedAt: "2026-12-01T10:00:00.000Z",
    fromCache: false,
  };
}

beforeEach(() => clearFeedCache());

test("an address that was never stored is a miss", () => {
  assert.equal(getCachedFeed(URL_A), undefined);
});

test("a stored result is returned and marked as coming from the cache", () => {
  setCachedFeed(URL_A, result("Alpha"), 60);
  const cached = getCachedFeed(URL_A);

  assert.equal(cached?.source.title, "Alpha");
  assert.equal(cached?.fromCache, true);
});

test("the cache keeps each address separate", () => {
  setCachedFeed(URL_A, result("Alpha"), 60);
  setCachedFeed(URL_B, result("Beta"), 60);

  assert.equal(getCachedFeed(URL_A)?.source.title, "Alpha");
  assert.equal(getCachedFeed(URL_B)?.source.title, "Beta");
});

test("invalidating one address leaves the others in place", () => {
  setCachedFeed(URL_A, result("Alpha"), 60);
  setCachedFeed(URL_B, result("Beta"), 60);
  invalidateFeed(URL_A);

  assert.equal(getCachedFeed(URL_A), undefined);
  assert.equal(getCachedFeed(URL_B)?.source.title, "Beta");
});

test("clearing the cache drops every entry", () => {
  setCachedFeed(URL_A, result("Alpha"), 60);
  setCachedFeed(URL_B, result("Beta"), 60);
  clearFeedCache();

  assert.equal(getCachedFeed(URL_A), undefined);
  assert.equal(getCachedFeed(URL_B), undefined);
});

test("a zero TTL is raised to one minute, so the entry is still stored", () => {
  setCachedFeed(URL_A, result("Alpha"), 0);
  assert.equal(getCachedFeed(URL_A)?.source.title, "Alpha");
});
