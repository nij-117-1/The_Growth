// src/features/practice/negotiation/lib/brief-line.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { briefLine } from "./brief-line";

test("markdown emphasis and list markers are removed", () => {
  assert.equal(briefLine("**A raise** of _8 per cent_ from\n- the next review"), "A raise of 8 per cent from the next review");
});

test("code fences are dropped from the preview", () => {
  assert.equal(briefLine("Goal ```x``` met"), "Goal met");
});

test("short text is returned whole", () => {
  assert.equal(briefLine("Keep costs flat."), "Keep costs flat.");
});

test("long text is cut at a word boundary with an ellipsis", () => {
  const long = "word ".repeat(80).trim();
  const line = briefLine(long);
  assert.ok(line.endsWith("…"));
  assert.ok(line.length <= 161);
  assert.ok(!/\s…$/.test(line));
});
