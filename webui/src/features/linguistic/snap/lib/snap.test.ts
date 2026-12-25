import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanSnap, type SnapResult } from "./snap";

const line = (original: string) => ({ original, reading: "", meaning: "m", action: "", uncertain: false });
const base: SnapResult = {
  readability: "clear", unreadableNote: "", textIsTarget: true, kind: "Sign", summary: "s", action: "",
  lines: [], words: [], objects: [],
};

test("an unreadable mark makes the line and the photo uncertain", () => {
  const out = cleanSnap({ ...base, lines: [line("出口"), line("[?]円"), line("  ")] });
  assert.equal(out.lines.length, 2);
  assert.equal(out.lines[1].uncertain, true);
  assert.equal(out.readability, "partial");
});

test("unreadable words are not offered for saving", () => {
  const out = cleanSnap({ ...base, words: [{ text: "[?]口", reading: "", meaning: "m" }] });
  assert.equal(out.words.length, 0);
});
