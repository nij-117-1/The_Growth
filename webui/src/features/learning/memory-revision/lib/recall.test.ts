/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/memory-revision/lib/recall.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { matchRecall, recallWords } from "./recall";

const hooks = [{ concept: "Mercury" }, { concept: "Venus" }, { concept: "Earth" }, { concept: "Hydrogen to Neon" }];

test("recallWords lower-cases, drops stop words and accents, and trims plural s", () => {
  assert.deepEqual(recallWords("The Planets, Café!"), ["planet", "cafe"]);
});

test("recallWords treats empty and punctuation-only text as no words", () => {
  assert.deepEqual(recallWords(""), []);
  assert.deepEqual(recallWords(" ,.; "), []);
});

test("matchRecall marks each item the typed text covers", () => {
  const result = matchRecall("mercury, then venus", hooks);
  assert.deepEqual(result.mentioned, [0, 1]);
  assert.deepEqual(result.missed, [2, 3]);
});

test("matchRecall is case-insensitive and ignores punctuation", () => {
  assert.deepEqual(matchRecall("EARTH!!!", hooks).mentioned, [2]);
});

test("a multi-word concept needs every main word", () => {
  assert.deepEqual(matchRecall("hydrogen", hooks).missed.includes(3), true);
  assert.deepEqual(matchRecall("hydrogen and neon", hooks).mentioned, [3]);
});

test("blank typed text covers nothing", () => {
  const result = matchRecall("   ", hooks);
  assert.deepEqual(result.mentioned, []);
  assert.deepEqual(result.missed, [0, 1, 2, 3]);
});

test("an item with only stop words is never shown as covered", () => {
  const result = matchRecall("to the of", [{ concept: "To" }]);
  assert.deepEqual(result.mentioned, []);
  assert.deepEqual(result.missed, [0]);
});

test("plural and singular forms match in both directions", () => {
  assert.deepEqual(matchRecall("planets", [{ concept: "Planet" }]).mentioned, [0]);
  assert.deepEqual(matchRecall("planet", [{ concept: "Planets" }]).mentioned, [0]);
});

test("mentioned and missed cover every hook exactly once", () => {
  const result = matchRecall("venus earth", hooks);
  assert.equal(result.mentioned.length + result.missed.length, hooks.length);
});
