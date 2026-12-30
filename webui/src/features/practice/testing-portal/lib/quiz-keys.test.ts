/**
 * Tests for the one-by-one quiz keys. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/testing-portal/lib/quiz-keys.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { clampIndex, optionForKey, stepForKey } from "./quiz-keys";

test("A to D pick an option in either case", () => {
  assert.equal(optionForKey("a"), "A");
  assert.equal(optionForKey("D"), "D");
  assert.equal(optionForKey("c"), "C");
});

test("other keys pick no option", () => {
  for (const key of ["E", "1", "Enter", " ", "Tab", "ab", ""]) assert.equal(optionForKey(key), null, key);
});

test("arrow keys move one question, other keys do not move", () => {
  assert.equal(stepForKey("ArrowLeft"), -1);
  assert.equal(stepForKey("ArrowRight"), 1);
  assert.equal(stepForKey("ArrowUp"), 0);
  assert.equal(stepForKey("a"), 0);
});

test("clampIndex keeps the index inside the set", () => {
  assert.equal(clampIndex(-1, 3), 0);
  assert.equal(clampIndex(5, 3), 2);
  assert.equal(clampIndex(1, 3), 1);
  assert.equal(clampIndex(4, 0), 0);
});
