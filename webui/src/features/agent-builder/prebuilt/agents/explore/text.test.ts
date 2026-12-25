import assert from "node:assert/strict";
import { test } from "node:test";
import { clip, slicePages, snippet } from "./text";

test("clip keeps short text and cuts long text to the limit", () => {
  assert.equal(clip("  hi  ", 10), "hi");
  assert.equal(clip("abcdefghij", 5), "abcd…");
});

test("snippet centres on the first match", () => {
  const text = `${"x ".repeat(300)}needle here`;
  const found = snippet(text, ["Needle"], 60);
  assert.ok(found.includes("needle") && found.startsWith("…"));
  assert.ok(snippet("short", ["zzz"]) === "short");
});

test("slicePages respects the page count, per page and total limits", () => {
  const pages = Array.from({ length: 10 }, () => "a".repeat(100));
  assert.equal(slicePages(pages, 1, 10).length, 5);
  assert.deepEqual(slicePages(pages, 9, 20).map((p) => p.page), [9, 10]);
  assert.equal(slicePages(pages, 11, 12).length, 0);
  const small = slicePages(pages, 1, 5, { pages: 5, perPage: 40, total: 60 });
  assert.deepEqual(small.map((p) => p.text.length), [40, 20]);
});
