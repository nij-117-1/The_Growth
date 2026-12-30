import { test } from "node:test";
import assert from "node:assert/strict";
import { findFillers, markFillers } from "./cuts";

test("findFillers: counts single filler words, ignoring case", () => {
  assert.deepEqual(findFillers("Um, so UM, we shipped it, uh, today."), [
    { word: "um", count: 2 },
    { word: "uh", count: 1 },
  ]);
});

test("findFillers: matches whole words only", () => {
  assert.deepEqual(findFillers("The summary has umbrellas and errors."), []);
});

test("findFillers: matches multi-word fillers across extra spaces and line breaks", () => {
  assert.deepEqual(findFillers("It was, you  know,\nkind of late."), [
    { word: "kind of", count: 1 },
    { word: "you know", count: 1 },
  ]);
});

test("findFillers: sorts by count, then alphabetically", () => {
  const found = findFillers("basically basically actually er");
  assert.deepEqual(found, [
    { word: "basically", count: 2 },
    { word: "actually", count: 1 },
    { word: "er", count: 1 },
  ]);
});

test("findFillers: empty text has no fillers", () => {
  assert.deepEqual(findFillers(""), []);
});

test("markFillers: joining the parts gives back the original text", () => {
  const text = "Um, the release, you know, slipped. Actually it is fixed.";
  const parts = markFillers(text);
  assert.equal(parts.map((part) => part.text).join(""), text);
});

test("markFillers: marks only the filler runs", () => {
  assert.deepEqual(markFillers("So um we can ship"), [
    { text: "So ", filler: false },
    { text: "um", filler: true },
    { text: " we can ship", filler: false },
  ]);
});

test("markFillers: text with no fillers is one unmarked part", () => {
  assert.deepEqual(markFillers("We ship Thursday."), [{ text: "We ship Thursday.", filler: false }]);
  assert.deepEqual(markFillers(""), []);
});
