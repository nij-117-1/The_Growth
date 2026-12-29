// src/features/dashboard/lib/quote-api.test.ts
// The ZenQuotes list is cached in module state, so the tests run in order: failures first
// (nothing cached yet), then one successful load that fills the cache for the filter tests.
import { test } from "node:test";
import assert from "node:assert/strict";
import { RateLimitError, fetchMotivationalQuote, requestZenQuote } from "./quote-api";

type Stub = { status: number; body?: unknown; reject?: Error };
const realFetch = globalThis.fetch;
let calls = 0;

function stubFetch(stub: Stub) {
  globalThis.fetch = (async () => {
    calls += 1;
    if (stub.reject) throw stub.reject;
    return { status: stub.status, ok: stub.status >= 200 && stub.status < 300, json: async () => stub.body };
  }) as unknown as typeof fetch;
}

function withRandom<T>(value: number, fn: () => Promise<T>): Promise<T> {
  const original = Math.random;
  Math.random = () => value;
  return fn().finally(() => {
    Math.random = original;
  });
}

const silenceConsole = async <T>(fn: () => Promise<T>): Promise<T> => {
  const original = console.error;
  console.error = () => {};
  try {
    return await fn();
  } finally {
    console.error = original;
  }
};

test("error path: a rate-limited ZenQuotes response throws RateLimitError when nothing is cached", async () => {
  stubFetch({ status: 429 });
  calls = 0;
  await assert.rejects(requestZenQuote(), (error: unknown) => error instanceof RateLimitError);
  assert.equal(calls, 1);
  globalThis.fetch = realFetch;
});

test("empty state: a failed fetch makes fetchMotivationalQuote return a built-in quote, never throw", async () => {
  stubFetch({ status: 500 });
  const quote = await silenceConsole(() => fetchMotivationalQuote());
  assert.ok(quote.text.length > 0);
  assert.ok(quote.author.length > 0);
  globalThis.fetch = realFetch;
});

test("happy path: the list is loaded once, blank authors become Unknown, and invalid rows are skipped", async () => {
  stubFetch({
    status: 200,
    body: [
      { q: " Keep going ", a: "" },
      { q: "", a: "Nobody" },
      { q: "Rise early and work hard", a: "  Ada Writer " },
      "not a record",
      { q: "Stay curious", a: "Lin Tester" },
    ],
  });
  calls = 0;

  const first = await withRandom(0, () => requestZenQuote());
  assert.deepEqual(first, { text: "Keep going", author: "Unknown" });

  const byKeyword = await requestZenQuote({ keyword: "  RISE " });
  assert.deepEqual(byKeyword, { text: "Rise early and work hard", author: "Ada Writer" });

  const byAuthor = await requestZenQuote({ author: "lin" });
  assert.deepEqual(byAuthor, { text: "Stay curious", author: "Lin Tester" });

  assert.equal(calls, 1, "later requests are served from the cache");
});

test("filter: a keyword and author that match nothing throws a helpful message", async () => {
  await assert.rejects(
    requestZenQuote({ keyword: "zebra", author: "nobody" }),
    /No quote matches those filters/,
  );
});

test("filter: a blank filter means any quote", async () => {
  const quote = await requestZenQuote({ keyword: "   ", author: "" });
  assert.ok(["Keep going", "Rise early and work hard", "Stay curious"].includes(quote.text));
});

test("cache: when the page can't reach ZenQuotes, the dashboard fetch still uses the cached list, not the fallback", async () => {
  stubFetch({ status: 500 });
  const quote = await fetchMotivationalQuote();
  assert.ok(["Keep going", "Rise early and work hard", "Stay curious"].includes(quote.text));
  globalThis.fetch = realFetch;
});
