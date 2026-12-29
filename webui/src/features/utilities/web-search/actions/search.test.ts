import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { searchWebAction } from "./search";

const realFetch = globalThis.fetch;
const realBase = process.env.SEARXNG_API_URL;
const realError = console.error;
afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
  if (realBase === undefined) delete process.env.SEARXNG_API_URL;
  else process.env.SEARXNG_API_URL = realBase;
});

const DDG_PAGE = `<html><body><div class="result"><h2><a class="result__a" href="https://example.com/tea">Tea &amp; you</a></h2><a class="result__snippet" href="#">A snippet</a></div></body></html>`;

function mockFetch(handler: (url: string) => Response | Promise<Response>): string[] {
  const urls: string[] = [];
  globalThis.fetch = (async (input: string | URL | Request) => {
    urls.push(String(input));
    return handler(String(input));
  }) as unknown as typeof fetch;
  return urls;
}

const base = { query: "green tea" };

test("happy path: defaults are applied and the response is returned as data", async () => {
  mockFetch(() => new Response(DDG_PAGE, { status: 200 }));
  const outcome = await searchWebAction({ ...base, query: "  green tea  " } as never);
  assert.equal(outcome.ok, true);
  if (!outcome.ok) return;
  assert.equal(outcome.data.query, "green tea");
  assert.equal(outcome.data.engine, "duckduckgo");
  assert.equal(outcome.data.page, 1);
  assert.deepEqual(outcome.data.results.map((r) => [r.title, r.url]), [["Tea & you", "https://example.com/tea"]]);
  assert.equal(typeof outcome.data.fetchedAt, "string");
});

test("routing: engine searxng goes to the configured SearXNG server", async () => {
  process.env.SEARXNG_API_URL = "http://searx.example.com:8080";
  const urls = mockFetch(() => new Response(JSON.stringify({ results: [] }), { status: 200 }));
  const outcome = await searchWebAction({ ...base, engine: "searxng" } as never);
  assert.equal(outcome.ok, true);
  assert.ok(urls[0].startsWith("http://searx.example.com:8080/search?"), urls[0]);
});

test("validation: empty and over-long queries are rejected with the schema message", async () => {
  mockFetch(() => {
    throw new Error("must not be called");
  });
  const empty = await searchWebAction({ ...base, query: "   " } as never);
  assert.deepEqual(empty, { ok: false, error: "Enter what you want to search for" });

  const long = await searchWebAction({ ...base, query: "a".repeat(301) } as never);
  assert.equal(long.ok, false);
  assert.equal(long.ok === false && long.error, "Maximum 300 characters");
});

test("validation: an out-of-range page or unknown engine is rejected", async () => {
  mockFetch(() => {
    throw new Error("must not be called");
  });
  for (const input of [{ ...base, page: 0 }, { ...base, page: 51 }, { ...base, engine: "bing" }]) {
    const outcome = await searchWebAction(input as never);
    assert.equal(outcome.ok, false, JSON.stringify(input));
  }
});

test("error path: a known search failure shows its own readable message", async () => {
  mockFetch(() => {
    throw new TypeError("fetch failed");
  });
  const outcome = await searchWebAction(base as never);
  assert.deepEqual(outcome, { ok: false, error: "Unable to reach DuckDuckGo (network error). Try again." });
});

test("error path: an unexpected failure gives a generic message and logs it", async () => {
  const logged: unknown[] = [];
  console.error = (...args: unknown[]) => logged.push(args);
  mockFetch(
    () =>
      ({
        ok: true,
        status: 200,
        text: async () => {
          throw new Error("internal detail");
        },
      }) as unknown as Response
  );
  const outcome = await searchWebAction(base as never);
  assert.deepEqual(outcome, { ok: false, error: "The search could not be completed. Try again." });
  assert.equal(logged.length, 1);
});
