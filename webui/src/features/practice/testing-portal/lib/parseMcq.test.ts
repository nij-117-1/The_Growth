/**
 * Tests for parseMcqText. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/testing-portal/lib/parseMcq.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMcqText } from "./parseMcq";

test("splits a question and its A) to D) options", () => {
  const parsed = parseMcqText("What is 2 + 2?\nA) 3\nB) 4\nC) 5\nD) 6");
  assert.deepEqual(parsed, {
    question: "What is 2 + 2?",
    options: { A: "3", B: "4", C: "5", D: "6" },
    count: 4,
  });
});

test("accepts the A. A: and (A) label styles", () => {
  assert.deepEqual(parseMcqText("Q?\nA. one\nB. two")?.options, { A: "one", B: "two" });
  assert.deepEqual(parseMcqText("Q?\nA: one\nB: two")?.options, { A: "one", B: "two" });
  assert.deepEqual(parseMcqText("Q?\n(A) one\n(B) two")?.options, { A: "one", B: "two" });
});

test("accepts lower-case labels and reports them in upper case", () => {
  const parsed = parseMcqText("Q?\na) one\nb) two");
  assert.deepEqual(parsed?.options, { A: "one", B: "two" });
  assert.equal(parsed?.count, 2);
});

test("adds continuation lines to the option before them", () => {
  const parsed = parseMcqText("Q?\nA) first part\nsecond part\nB) other");
  assert.equal(parsed?.options.A, "first part second part");
  assert.equal(parsed?.options.B, "other");
});

test("ignores blank lines between options", () => {
  const parsed = parseMcqText("Q?\nA) one\n\nB) two");
  assert.deepEqual(parsed?.options, { A: "one", B: "two" });
});

test("keeps multi-line question text and handles CRLF line endings", () => {
  const parsed = parseMcqText("Line one.\r\nLine two?\r\nA) yes\r\nB) no");
  assert.equal(parsed?.question, "Line one.\nLine two?");
  assert.deepEqual(parsed?.options, { A: "yes", B: "no" });
});

test("returns null when fewer than two options are found", () => {
  assert.equal(parseMcqText("Just a question."), null);
  assert.equal(parseMcqText("Q?\nA) only one"), null);
});

test("returns null when a label is out of order", () => {
  assert.equal(parseMcqText("Q?\nA) one\nC) three"), null);
});
