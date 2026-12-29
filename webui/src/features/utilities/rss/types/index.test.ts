/**
 * Tests for the RSS input rules: a feed needs a name, category and http(s) address; javascript: and
 * data: addresses are refused; a partial update keeps unspecified fields as they were. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/utilities/rss/types/index.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_FILTERS, RssFeedInputSchema, RssFeedPatchSchema, RSS_TIME_RANGES } from "./index";

const VALID = {
  name: "Example News",
  url: "https://news.example.com/feed.xml",
  category: "News",
  enabled: true,
  refreshIntervalMinutes: 60,
};

test("a complete valid feed input is accepted", () => {
  assert.equal(RssFeedInputSchema.safeParse(VALID).success, true);
});

test("a missing or blank name, or a blank category, is rejected", () => {
  const cases: Array<Partial<typeof VALID>> = [{ name: "" }, { name: "   " }, { category: "  " }];
  for (const override of cases) {
    assert.equal(RssFeedInputSchema.safeParse({ ...VALID, ...override }).success, false, JSON.stringify(override));
  }
});

test("names longer than 120 characters are rejected", () => {
  assert.equal(RssFeedInputSchema.safeParse({ ...VALID, name: "n".repeat(121) }).success, false);
  assert.equal(RssFeedInputSchema.safeParse({ ...VALID, name: "n".repeat(120) }).success, true);
});

test("only http and https addresses are accepted", () => {
  const cases: Array<[string, boolean]> = [
    ["https://news.example.com/feed.xml", true],
    ["http://news.example.com/feed.xml", true],
    ["javascript:alert(1)", false],
    ["data:text/xml,<rss/>", false],
    ["ftp://news.example.com/feed.xml", false],
    ["news.example.com/feed.xml", false],
    ["", false],
  ];
  for (const [url, ok] of cases) {
    assert.equal(RssFeedInputSchema.safeParse({ ...VALID, url }).success, ok, url);
  }
});

test("the refresh interval must be a whole number from 1 to 1440 minutes", () => {
  const cases: Array<[number, boolean]> = [
    [1, true],
    [1440, true],
    [0, false],
    [1441, false],
    [30.5, false],
  ];
  for (const [refreshIntervalMinutes, ok] of cases) {
    assert.equal(RssFeedInputSchema.safeParse({ ...VALID, refreshIntervalMinutes }).success, ok, String(refreshIntervalMinutes));
  }
});

test("a partial update accepts any subset of fields and does not invent defaults", () => {
  const parsed = RssFeedPatchSchema.safeParse({ name: "Renamed" });
  assert.equal(parsed.success, true);
  assert.deepEqual(parsed.success && parsed.data, { name: "Renamed" });
});

test("a partial update still checks the fields it does include", () => {
  assert.equal(RssFeedPatchSchema.safeParse({ url: "javascript:alert(1)" }).success, false);
  assert.equal(RssFeedPatchSchema.safeParse({ refreshIntervalMinutes: 0 }).success, false);
});

test("the viewer's default filters show everything", () => {
  assert.deepEqual(DEFAULT_FILTERS, { feedId: "all", category: "all", search: "", timeRange: "all" });
  assert.deepEqual([...RSS_TIME_RANGES], ["all", "24h", "7d", "30d"]);
});
