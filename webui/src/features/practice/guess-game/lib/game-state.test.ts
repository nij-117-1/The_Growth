/**
 * Tests for the Guess Game pure logic. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/guess-game/lib/game-state.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { isExactMatch, redactAnswer, warmthLabel } from "./game-state";

test("exact match ignores case, articles, accents, and punctuation", () => {
  assert.ok(isExactMatch("matrix!", "The Matrix"));
  assert.ok(isExactMatch("amelie", "Amélie"));
  assert.ok(!isExactMatch("matrix 2", "The Matrix"));
  assert.ok(!isExactMatch("?", "!"));
});

test("redactAnswer hides the answer but not words that merely contain it", () => {
  assert.equal(redactAnswer("Think of the  matrix.", "The Matrix"), "Think of the  ▒▒▒.");
  assert.equal(redactAnswer("A category of cats", "cat"), "A category of cats");
  assert.equal(redactAnswer("It is (500) Days of Summer", "(500) Days of Summer"), "It is ▒▒▒");
});

test("warmthLabel", () => {
  assert.deepEqual([0, 0.3, 0.6, 0.9].map(warmthLabel), ["Cold", "Lukewarm", "Warm", "Very close"]);
});
