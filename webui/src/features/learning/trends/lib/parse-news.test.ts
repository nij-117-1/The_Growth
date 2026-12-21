// src/features/learning/trends/lib/parse-news.test.ts
/** Run: node -e "require('jiti')(process.cwd())('./src/features/learning/trends/lib/parse-news.test.ts')" from webui/ */
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeNewsUrl, parseNewsPayload, sortNewestFirst, toIsoDate, type NewsHit } from "./parse-news";
import { buildNewsQuery } from "./query";

const hit = (title: string, published_at: string | null): NewsHit => ({
  title,
  url: `https://a.example.com/${title}`,
  host: "a.example.com",
  snippet: "",
  published_at,
});

test("sortNewestFirst orders by date and puts undated items last", () => {
  const sorted = sortNewestFirst([
    hit("old", "2026-12-01T00:00:00.000Z"),
    hit("undated-1", null),
    hit("new", "2026-12-20T00:00:00.000Z"),
    hit("undated-2", null),
  ]);
  assert.deepEqual(
    sorted.map((h) => h.title),
    ["new", "old", "undated-1", "undated-2"],
  );
});

test("buildNewsQuery adds news terms only when latest-only is on", () => {
  assert.equal(buildNewsQuery("  Electric   vehicles ", true), "Electric vehicles latest news");
  assert.equal(buildNewsQuery("Electric vehicles", false), "Electric vehicles");
  assert.equal(buildNewsQuery("AI news", true), "AI news");
  assert.equal(buildNewsQuery("latest chips", true), "latest chips");
});

test("normalizeNewsUrl keeps http(s) only and strips fragment and trailing slash", () => {
  assert.equal(normalizeNewsUrl("https://example.com/a/#top"), "https://example.com/a");
  assert.equal(normalizeNewsUrl("javascript:alert(1)"), null);
  assert.equal(normalizeNewsUrl("not a url"), null);
});

test("toIsoDate returns ISO text, or null for missing or unreadable dates", () => {
  assert.equal(toIsoDate("2026-12-20T10:00:00Z"), "2026-12-20T10:00:00.000Z");
  assert.equal(toIsoDate(null), null);
  assert.equal(toIsoDate(""), null);
  assert.equal(toIsoDate("yesterday-ish"), null);
});

test("parseNewsPayload drops invalid rows and duplicates, and reads dates", () => {
  const payload = {
    results: [
      { title: "AI chips rise", url: "https://news.example.com/chips", content: " Chip sales up. ", publishedDate: "2026-12-19T08:00:00Z" },
      { title: "Duplicate", url: "https://news.example.com/chips/#x", content: "", publishedDate: null },
      { title: "Bad scheme", url: "javascript:void(0)", content: "", publishedDate: null },
      { title: "", url: "https://news.example.com/empty-title", content: "", publishedDate: null },
      "not an object",
      { title: "No date", url: "https://www.example.org/story", content: "", publishedDate: null },
    ],
  };
  const hits = parseNewsPayload(payload, 10);
  assert.equal(hits.length, 2);
  assert.deepEqual(hits[0], {
    title: "AI chips rise",
    url: "https://news.example.com/chips",
    host: "news.example.com",
    snippet: "Chip sales up.",
    published_at: "2026-12-19T08:00:00.000Z",
  });
  assert.equal(hits[1].host, "example.org");
  assert.equal(hits[1].published_at, null);
});

test("parseNewsPayload respects the limit and handles a bad payload", () => {
  const many = { results: Array.from({ length: 8 }, (_, i) => ({ title: `T${i}`, url: `https://a.example.com/${i}` })) };
  assert.equal(parseNewsPayload(many, 3).length, 3);
  assert.deepEqual(parseNewsPayload({ nope: true }, 5), []);
  assert.deepEqual(parseNewsPayload(null, 5), []);
});
