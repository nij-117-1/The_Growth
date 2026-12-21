// src/features/learning/resource-suggestor/lib/sources.test.ts
/**
 * Tests for the web-mode link rules. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/resource-suggestor/lib/sources.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { dedupeCandidates, keepListedResources, normalizeUrl, type SourceCandidate } from "./sources";

function hit(url: string, title = "Title"): SourceCandidate {
  return { title, url, host: "example.com", snippet: "", query: "q" };
}

test("normalizeUrl keeps http and https, lowercases the host, drops the hash and trailing slash", () => {
  assert.equal(normalizeUrl("https://Example.com/course/#intro"), "https://example.com/course");
  assert.equal(normalizeUrl("http://example.com/"), "http://example.com");
});

test("normalizeUrl rejects non-web schemes and junk", () => {
  assert.equal(normalizeUrl("javascript:alert(1)"), null);
  assert.equal(normalizeUrl("file:///etc/passwd"), null);
  assert.equal(normalizeUrl("not a url"), null);
  assert.equal(normalizeUrl(""), null);
});

test("dedupeCandidates keeps the first hit per URL and respects the cap", () => {
  const out = dedupeCandidates(
    [hit("https://a.com/x", "first"), hit("https://a.com/x/", "dup"), hit("https://b.com"), hit("https://c.com")],
    2,
  );
  assert.deepEqual(out.map((c) => c.title), ["first", "Title"]);
  assert.equal(out.length, 2);
});

test("keepListedResources keeps only resources whose url came from the search", () => {
  const candidates = dedupeCandidates([hit("https://course.example.org/ml")], 10);
  const kept = keepListedResources(
    [
      { title: "Listed", url: "https://course.example.org/ml/" },
      { title: "Invented", url: "https://made-up.example.net/guide" },
      { title: "No link" },
      { title: "Bad scheme", url: "javascript:void(0)" },
    ],
    candidates,
  );
  assert.equal(kept.length, 1);
  assert.equal(kept[0].title, "Listed");
  assert.equal(kept[0].url, "https://course.example.org/ml");
  assert.equal(kept[0].verified, true);
});

test("keepListedResources returns nothing when no candidates were searched", () => {
  assert.deepEqual(keepListedResources([{ title: "A", url: "https://a.com" }], []), []);
});
