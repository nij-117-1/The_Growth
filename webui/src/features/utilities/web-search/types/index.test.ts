import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SearchFormSchema,
  SearchRequestSchema,
  WebSearchResponseSchema,
  engineLabel,
  hasAdvancedFilters,
  type SearchFormValues,
} from "./index";

test("engineLabel: names each engine the way the page says it", () => {
  assert.equal(engineLabel("duckduckgo"), "DuckDuckGo");
  assert.equal(engineLabel("searxng"), "SearXNG");
});

test("happy path: a bare query gets every default", () => {
  const parsed = SearchFormSchema.parse({ query: "  green tea  " });
  assert.deepEqual(parsed, {
    query: "green tea",
    engine: "duckduckgo",
    result_count: "10",
    region: "wt-wt",
    time_range: "any",
    safe_search: "-1",
  });
});

test("boundary: query length is limited to 300 characters after trimming", () => {
  assert.equal(SearchFormSchema.safeParse({ query: "a".repeat(300) }).success, true);
  assert.equal(SearchFormSchema.safeParse({ query: "a".repeat(301) }).success, false);
  assert.equal(SearchFormSchema.safeParse({ query: `  ${"a".repeat(300)}  ` }).success, true);
});

test("invalid input is rejected", () => {
  const cases: Array<[string, Record<string, unknown>]> = [
    ["empty query", { query: "   " }],
    ["missing query", {}],
    ["unknown engine", { query: "x", engine: "bing" }],
    ["result count not offered", { query: "x", result_count: "7" }],
    ["unknown time range", { query: "x", time_range: "hour" }],
    ["unknown safe search level", { query: "x", safe_search: "2" }],
    ["empty region", { query: "x", region: "" }],
    ["region too long", { query: "x", region: "a".repeat(11) }],
  ];
  for (const [name, input] of cases) {
    assert.equal(SearchFormSchema.safeParse(input).success, false, name);
  }
});

test("request schema: page defaults to 1 and is bounded 1..50", () => {
  const base = { query: "x" };
  assert.equal(SearchRequestSchema.parse(base).page, 1);
  assert.equal(SearchRequestSchema.parse({ ...base, page: 50 }).page, 50);
  assert.equal(SearchRequestSchema.safeParse({ ...base, page: 0 }).success, false);
  assert.equal(SearchRequestSchema.safeParse({ ...base, page: 51 }).success, false);
  assert.equal(SearchRequestSchema.safeParse({ ...base, page: 1.5 }).success, false);
});

test("request schema: vqd token must be digits and dashes only", () => {
  const base = { query: "x" };
  assert.equal(SearchRequestSchema.safeParse({ ...base, vqd: "4-1234567890" }).success, true);
  assert.equal(SearchRequestSchema.safeParse({ ...base, vqd: "abc" }).success, false);
  assert.equal(SearchRequestSchema.safeParse({ ...base, vqd: "1;drop" }).success, false);
});

test("response schema: nextStart may be null and results are validated", () => {
  const ok = {
    query: "x",
    engine: "searxng",
    page: 1,
    results: [{ title: "T", url: "https://example.com", host: "example.com", snippet: "" }],
    nextStart: null,
    fetchedAt: "2026-12-29T00:00:00.000Z",
  };
  assert.equal(WebSearchResponseSchema.safeParse(ok).success, true);
  assert.equal(WebSearchResponseSchema.safeParse({ ...ok, nextStart: -1 }).success, false);
  assert.equal(WebSearchResponseSchema.safeParse({ ...ok, results: [{ ...ok.results[0], title: "" }] }).success, false);
});

test("hasAdvancedFilters: true only when a filter differs from its default", () => {
  const base: SearchFormValues = {
    query: "x",
    engine: "duckduckgo",
    result_count: "10",
    region: "wt-wt",
    time_range: "any",
    safe_search: "-1",
  };
  const cases: Array<[string, Partial<SearchFormValues>, boolean]> = [
    ["all defaults", {}, false],
    ["engine and count do not count as advanced", { engine: "searxng", result_count: "20" }, false],
    ["region changed", { region: "de-de" }, true],
    ["time range changed", { time_range: "w" }, true],
    ["safe search changed", { safe_search: "1" }, true],
  ];
  for (const [name, change, expected] of cases) {
    assert.equal(hasAdvancedFilters({ ...base, ...change }), expected, name);
  }
});
