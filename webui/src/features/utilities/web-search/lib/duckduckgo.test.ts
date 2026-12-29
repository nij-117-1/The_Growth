import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { searchDuckDuckGo } from "./duckduckgo";
import { SearchError } from "./search-error";
import type { SearchRequest } from "../types";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

type Call = { url: string; body: URLSearchParams };
type MockReply = string | { status: number; body: string } | Error;

/** Replies in order; records every request. */
function mockFetch(replies: MockReply[]): Call[] {
  const calls: Call[] = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(input), body: new URLSearchParams(String(init?.body ?? "")) });
    const next = replies.shift();
    if (next === undefined) throw new Error("no mock reply left");
    if (next instanceof Error) throw next;
    const { status, body } = typeof next === "string" ? { status: 200, body: next } : next;
    return new Response(body, { status });
  }) as unknown as typeof fetch;
  return calls;
}

const req = (over: Partial<SearchRequest> = {}): SearchRequest => ({
  query: "green tea",
  engine: "duckduckgo",
  result_count: "10",
  region: "wt-wt",
  time_range: "any",
  safe_search: "-1",
  page: 1,
  ...over,
});

const hitHtml = (href: string, title: string) =>
  `<div class="result"><h2><a rel="nofollow" class="result__a" href="${href}">${title}</a></h2>`;
const snippetHtml = (text: string) => `<a class="result__snippet" href="#">${text}</a></div>`;
const page = (...items: string[]) => `<html><body>${items.join("")}</body></html>`;
const uddg = (target: string) => `//duckduckgo.com/l/?uddg=${encodeURIComponent(target)}&amp;rut=abc`;

test("happy path: unwraps redirect links, cleans title and snippet, attaches snippets", async () => {
  mockFetch([
    page(
      hitHtml(uddg("https://www.example.com/tea"), "Tea <b>guide</b> &amp; more") + snippetHtml("Brew &quot;well&quot;"),
      hitHtml(uddg("https://example.org/brew"), "Brewing") + snippetHtml("Steep for 3 minutes")
    ),
  ]);
  const out = await searchDuckDuckGo(req(), 10);
  assert.deepEqual(out.results, [
    { title: "Tea guide & more", url: "https://www.example.com/tea", host: "example.com", snippet: 'Brew "well"' },
    { title: "Brewing", url: "https://example.org/brew", host: "example.org", snippet: "Steep for 3 minutes" },
  ]);
  assert.equal(out.nextStart, null);
});

test("empty state: a 'No results' page gives an empty list and no next page", async () => {
  const calls = mockFetch([page('<div class="no-results">No results.</div>')]);
  assert.deepEqual(await searchDuckDuckGo(req({ query: "zzqxv" }), 10), { results: [], nextStart: null });
  assert.equal(calls.length, 1);
});

test("sponsored links and unsafe links are dropped; duplicate URLs are kept once", async () => {
  mockFetch([
    page(
      hitHtml("//duckduckgo.com/y.js?ad=1", "Ad") + snippetHtml("buy now"),
      hitHtml("javascript:alert(1)", "Script") + snippetHtml("x"),
      hitHtml("https://user:pw@example.com/", "Creds") + snippetHtml("x"),
      hitHtml(uddg("https://example.com/same"), "First") + snippetHtml("one"),
      hitHtml(uddg("https://example.com/same"), "Second") + snippetHtml("two")
    ),
  ]);
  const out = await searchDuckDuckGo(req(), 10);
  assert.deepEqual(
    out.results.map((r) => [r.title, r.url]),
    [["First", "https://example.com/same"]]
  );
});

test("a real result with its own uddg parameter is not unwrapped", async () => {
  mockFetch([page(hitHtml("https://example.com/?uddg=https%3A%2F%2Fother.test", "Own param") + snippetHtml("x"))]);
  const out = await searchDuckDuckGo(req(), 10);
  assert.equal(out.results[0].url, "https://example.com/?uddg=https%3A%2F%2Fother.test");
});

test("entities: decimal and hex numeric entities are decoded", async () => {
  mockFetch([page(hitHtml("https://example.com/a", "&#65;&#x42;&lt;C&gt;") + snippetHtml("x"))]);
  const out = await searchDuckDuckGo(req(), 10);
  assert.equal(out.results[0].title, "AB<C>");
});

test("boundary: limit caps the results and a full page reports the next offset", async () => {
  mockFetch([
    page(
      hitHtml("https://example.com/1", "One") + snippetHtml("a"),
      hitHtml("https://example.com/2", "Two") + snippetHtml("b"),
      hitHtml("https://example.com/3", "Three") + snippetHtml("c")
    ),
  ]);
  const out = await searchDuckDuckGo(req(), 2);
  assert.equal(out.results.length, 2);
  assert.equal(out.nextStart, 2);
});

test("boundary: a partial page means the stream has ended", async () => {
  mockFetch([page(hitHtml("https://example.com/1", "One") + snippetHtml("a"))]);
  const out = await searchDuckDuckGo(req(), 5);
  assert.equal(out.results.length, 1);
  assert.equal(out.nextStart, null);
});

test("the session token is captured from the page markup", async () => {
  mockFetch([page(`<script>vqd="4-1234567890"</script>`, hitHtml("https://example.com/1", "One") + snippetHtml("a"))]);
  const out = await searchDuckDuckGo(req(), 10);
  assert.equal(out.vqd, "4-1234567890");
});

test("request body: page 1 has no offset; filters map to kl, df and kp", async () => {
  const calls = mockFetch([page('<div class="no-results">No results.</div>')]);
  await searchDuckDuckGo(req({ region: "de-de", time_range: "m", safe_search: "1" }), 10);
  const body = calls[0].body;
  assert.equal(calls[0].url, "https://html.duckduckgo.com/html/");
  assert.equal(body.get("q"), "green tea");
  assert.equal(body.get("kl"), "de-de");
  assert.equal(body.get("df"), "m");
  assert.equal(body.get("kp"), "1");
  assert.equal(body.has("s"), false);
  assert.equal(body.has("vqd"), false);
});

test("request body: page 2 uses offset (page-1)*count and the session token", async () => {
  const calls = mockFetch([page('<div class="no-results">No results.</div>')]);
  await searchDuckDuckGo(req({ page: 3, result_count: "20", time_range: "any", vqd: "4-99887766" }), 20);
  const body = calls[0].body;
  assert.equal(body.get("s"), "40");
  assert.equal(body.get("dc"), "41");
  assert.equal(body.get("vqd"), "4-99887766");
  assert.equal(body.has("df"), false);
});

test("fallback: when /html has no results, /lite is tried for an unfiltered search", async () => {
  const lite = page(
    '<a class="result-link" href="https://example.com/lite">Lite title</a>' +
      '<td class="result-snippet">Lite snippet</td>'
  );
  const calls = mockFetch(["<html>empty</html>", lite]);
  const out = await searchDuckDuckGo(req(), 10);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, "https://lite.duckduckgo.com/lite/");
  assert.deepEqual(out.results, [
    { title: "Lite title", url: "https://example.com/lite", host: "example.com", snippet: "Lite snippet" },
  ]);
});

test("no /lite fallback when a date filter is set, because it would ignore the filter", async () => {
  const calls = mockFetch(["<html>empty</html>"]);
  await assert.rejects(
    searchDuckDuckGo(req({ time_range: "d" }), 10),
    (error: unknown) => error instanceof SearchError && /could not read/.test(error.message)
  );
  assert.equal(calls.length, 1);
});

test("error: a bot-check page gives the blocked message", async () => {
  mockFetch([page('<div id="anomaly-modal"></div>'), "<html>empty</html>"]);
  await assert.rejects(
    searchDuckDuckGo(req(), 10),
    (error: unknown) => error instanceof SearchError && /not a bot/.test(error.message)
  );
});

test("error: a bot check on /lite gives the blocked message", async () => {
  mockFetch(["<html>empty</html>", page('<form class="challenge-form"></form>')]);
  await assert.rejects(
    searchDuckDuckGo(req(), 10),
    (error: unknown) => error instanceof SearchError && /not a bot/.test(error.message)
  );
});

test("error: HTTP failure and network failure give readable messages", async () => {
  mockFetch([{ status: 503, body: "" }]);
  await assert.rejects(
    searchDuckDuckGo(req(), 10),
    (error: unknown) => error instanceof SearchError && error.message === "DuckDuckGo request failed (HTTP 503)."
  );

  mockFetch([new TypeError("fetch failed")]);
  await assert.rejects(
    searchDuckDuckGo(req(), 10),
    (error: unknown) => error instanceof SearchError && error.message === "Unable to reach DuckDuckGo (network error). Try again."
  );

  const timeout = new Error("timed out");
  timeout.name = "TimeoutError";
  mockFetch([timeout]);
  await assert.rejects(
    searchDuckDuckGo(req(), 10),
    (error: unknown) => error instanceof SearchError && /request timed out/.test(error.message)
  );
});

test("error: an unexpectedly large page is refused", async () => {
  mockFetch([page("x".repeat(3_000_001))]);
  await assert.rejects(
    searchDuckDuckGo(req(), 10),
    (error: unknown) => error instanceof SearchError && /unexpectedly large/.test(error.message)
  );
});
