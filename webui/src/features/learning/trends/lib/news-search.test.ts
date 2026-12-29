// src/features/learning/trends/lib/news-search.test.ts
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { searchNews } from "./news-search";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.SEARXNG_API_URL;
});

function stubFetch(handler: (url: URL) => Response | Promise<Response>) {
  const calls: URL[] = [];
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = new URL(String(input));
    calls.push(url);
    return handler(url);
  }) as typeof fetch;
  return calls;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

test("searchNews asks SearXNG for news with the mapped time range", async () => {
  process.env.SEARXNG_API_URL = "http://search.example.com:8080/";
  const cases = [
    ["d", "day"],
    ["w", "week"],
    ["m", "month"],
    ["y", "year"],
  ] as const;
  for (const [window, range] of cases) {
    const calls = stubFetch(() => json({ results: [] }));
    await searchNews("solar power latest news", window);
    const url = calls[0];
    assert.equal(url.origin + url.pathname, "http://search.example.com:8080/search", "trailing slash removed from base");
    assert.equal(url.searchParams.get("q"), "solar power latest news");
    assert.equal(url.searchParams.get("format"), "json");
    assert.equal(url.searchParams.get("categories"), "news");
    assert.equal(url.searchParams.get("time_range"), range);
    assert.equal(url.searchParams.get("safesearch"), "1");
  }
});

test("searchNews returns parsed hits and caps them at 12", async () => {
  stubFetch(() =>
    json({
      results: Array.from({ length: 20 }, (_, i) => ({ title: `Story ${i}`, url: `https://news.example.com/s/${i}` })),
    }),
  );
  const hits = await searchNews("topic", "w");
  assert.equal(hits.length, 12);
  assert.equal(hits[0].title, "Story 0");
});

test("searchNews returns an empty list when the engine has no results", async () => {
  stubFetch(() => json({ results: [] }));
  assert.deepEqual(await searchNews("nothing here", "d"), []);
});

test("searchNews maps failures to readable messages without leaking the server URL", async () => {
  process.env.SEARXNG_API_URL = "http://10.0.0.5:8888";
  const cases: Array<[string, () => Response | Promise<Response>, RegExp]> = [
    ["HTTP error", () => new Response("no", { status: 403 }), /HTTP 403/],
    ["HTTP 500", () => new Response("no", { status: 500 }), /HTTP 500/],
    ["non-JSON body", () => new Response("<html>", { status: 200 }), /non-JSON/],
  ];
  for (const [label, handler, message] of cases) {
    stubFetch(handler);
    await assert.rejects(searchNews("topic", "w"), (error: Error) => {
      assert.match(error.message, message, label);
      assert.doesNotMatch(error.message, /10\.0\.0\.5/, `${label}: server address must not leak`);
      return true;
    });
  }
});

test("searchNews reports network errors and timeouts in plain words", async () => {
  process.env.SEARXNG_API_URL = "http://10.0.0.5:8888";
  stubFetch(() => {
    throw new TypeError("fetch failed");
  });
  await assert.rejects(searchNews("topic", "w"), (error: Error) => {
    assert.match(error.message, /network error/);
    assert.doesNotMatch(error.message, /10\.0\.0\.5/);
    return true;
  });

  stubFetch(() => {
    const error = new Error("The operation was aborted due to timeout");
    error.name = "TimeoutError";
    throw error;
  });
  await assert.rejects(searchNews("topic", "w"), /request timed out/);
});
