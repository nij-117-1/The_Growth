import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { searchSearxNg } from "./searxng";
import { SearchError } from "./search-error";
import type { SearchRequest } from "../types";

const realFetch = globalThis.fetch;
const realBase = process.env.SEARXNG_API_URL;
afterEach(() => {
  globalThis.fetch = realFetch;
  if (realBase === undefined) delete process.env.SEARXNG_API_URL;
  else process.env.SEARXNG_API_URL = realBase;
});

type Reply = { status?: number; text: string } | Error;

function mockFetch(reply: Reply): { url: () => URL } {
  let seen = "";
  globalThis.fetch = (async (input: string | URL | Request) => {
    seen = String(input);
    if (reply instanceof Error) throw reply;
    return new Response(reply.text, { status: reply.status ?? 200 });
  }) as unknown as typeof fetch;
  return { url: () => new URL(seen) };
}

const json = (value: unknown) => ({ text: JSON.stringify(value) });

const req = (over: Partial<SearchRequest> = {}): SearchRequest => ({
  query: "green tea",
  engine: "searxng",
  result_count: "10",
  region: "us-en",
  time_range: "any",
  safe_search: "-1",
  page: 1,
  ...over,
});

test("happy path: maps results and reads the search parameters", async () => {
  const seen = mockFetch(
    json({
      results: [{ title: "Tea guide", url: "https://www.example.com/tea", content: "All about tea" }],
    })
  );
  const out = await searchSearxNg(req({ time_range: "w", safe_search: "1", page: 2 }), 10);
  const url = seen.url();
  assert.equal(url.pathname, "/search");
  assert.equal(url.searchParams.get("q"), "green tea");
  assert.equal(url.searchParams.get("format"), "json");
  assert.equal(url.searchParams.get("pageno"), "2");
  assert.equal(url.searchParams.get("language"), "en-US");
  assert.equal(url.searchParams.get("time_range"), "week");
  assert.equal(url.searchParams.get("safesearch"), "2");
  assert.deepEqual(out.results, [
    { title: "Tea guide", url: "https://www.example.com/tea", host: "example.com", snippet: "All about tea" },
  ]);
});

test("parameter mapping table: safe search, time range and region", async () => {
  const cases: Array<[Partial<SearchRequest>, Record<string, string | null>]> = [
    [{ safe_search: "-2" }, { safesearch: "0" }],
    [{ safe_search: "-1" }, { safesearch: "1" }],
    [{ safe_search: "1" }, { safesearch: "2" }],
    [{ time_range: "d" }, { time_range: "day" }],
    [{ time_range: "m" }, { time_range: "month" }],
    [{ time_range: "y" }, { time_range: "year" }],
    [{ time_range: "any" }, { time_range: null }],
    [{ region: "wt-wt" }, { language: null }],
    [{ region: "de-de" }, { language: "de-DE" }],
  ];
  for (const [change, expected] of cases) {
    const seen = mockFetch(json({ results: [] }));
    await searchSearxNg(req(change), 10);
    for (const [key, value] of Object.entries(expected)) {
      assert.equal(seen.url().searchParams.get(key), value, `${JSON.stringify(change)} -> ${key}`);
    }
  }
});

test("empty state: no results gives an empty list and no next page", async () => {
  mockFetch(json({ results: [] }));
  assert.deepEqual(await searchSearxNg(req(), 10), { results: [], nextStart: null });
});

test("invalid entries are skipped: wrong types, empty title, unsafe URL, duplicates", async () => {
  mockFetch(
    json({
      results: [
        null,
        "text",
        { title: "No url" },
        { url: "https://example.com/no-title" },
        { title: "", url: "https://example.com/empty-title" },
        { title: "Bad scheme", url: "file:///etc/passwd" },
        { title: "Creds", url: "https://user:pw@example.com/" },
        { title: "Keep", url: "https://example.com/keep", content: 42 },
        { title: "Dup", url: "https://example.com/keep" },
      ],
    })
  );
  const out = await searchSearxNg(req(), 10);
  assert.deepEqual(out.results, [{ title: "Keep", url: "https://example.com/keep", host: "example.com", snippet: "" }]);
});

test("boundary: a full page sets the next page; a short page ends the stream", async () => {
  const entries = [1, 2, 3].map((n) => ({ title: `T${n}`, url: `https://example.com/${n}` }));
  mockFetch(json({ results: entries }));
  const full = await searchSearxNg(req({ page: 4 }), 3);
  assert.equal(full.results.length, 3);
  assert.equal(full.nextStart, 5);

  mockFetch(json({ results: entries }));
  const short = await searchSearxNg(req({ page: 4 }), 5);
  assert.equal(short.nextStart, null);
});

test("boundary: the server base URL trailing slashes are removed", async () => {
  process.env.SEARXNG_API_URL = "http://searx.example.com:8080///";
  const seen = mockFetch(json({ results: [] }));
  await searchSearxNg(req(), 10);
  assert.equal(seen.url().origin, "http://searx.example.com:8080");
  assert.equal(seen.url().pathname, "/search");
});

test("error: HTTP failure reports the status", async () => {
  mockFetch({ status: 503, text: "down" });
  await assert.rejects(
    searchSearxNg(req(), 10),
    (error: unknown) => error instanceof SearchError && error.message === "SearXNG request failed (HTTP 503)."
  );
});

test("error: a non-JSON body and a wrong payload shape are reported", async () => {
  mockFetch({ text: "<html>not json</html>" });
  await assert.rejects(
    searchSearxNg(req(), 10),
    (error: unknown) => error instanceof SearchError && error.message === "SearXNG returned a non-JSON response."
  );

  mockFetch(json({ hits: [] }));
  await assert.rejects(
    searchSearxNg(req(), 10),
    (error: unknown) => error instanceof SearchError && /unexpected response shape/.test(error.message)
  );
});

test("error: network and timeout failures do not reveal the server address", async () => {
  process.env.SEARXNG_API_URL = "http://searx.example.com:8080";
  mockFetch(new TypeError("fetch failed"));
  await assert.rejects(
    searchSearxNg(req(), 10),
    (error: unknown) =>
      error instanceof SearchError &&
      error.message.includes("network error") &&
      !error.message.includes("searx.example.com")
  );

  const timeout = new Error("timed out");
  timeout.name = "TimeoutError";
  mockFetch(timeout);
  await assert.rejects(
    searchSearxNg(req(), 10),
    (error: unknown) => error instanceof SearchError && error.message.includes("request timed out")
  );
});
