/**
 * Tests for the option marks shown after a solve. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/testing-portal/lib/option-marks.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { optionMark } from "./option-marks";

test("no mark before a result exists", () => {
  assert.equal(optionMark("A", null), null);
  assert.equal(optionMark("A", undefined), null);
});

test("the correct option is marked, whether or not the user picked it", () => {
  assert.equal(optionMark("B", { correct_option: "B", user_choice: "" }), "correct");
  assert.equal(optionMark("B", { correct_option: "B", user_choice: "B" }), "correct");
});

test("a wrong pick is marked, and other options are not", () => {
  const solved = { correct_option: "B", user_choice: "D" };
  assert.equal(optionMark("D", solved), "wrong-pick");
  assert.equal(optionMark("A", solved), null);
  assert.equal(optionMark("C", solved), null);
});

test("an empty result has no marks", () => {
  assert.equal(optionMark("A", { correct_option: "", user_choice: "A" }), null);
});
