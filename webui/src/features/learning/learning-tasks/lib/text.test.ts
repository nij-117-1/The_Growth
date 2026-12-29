/**
 * Tests for the text and list readers used on model output and stored data. Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/learning/learning-tasks/lib/text.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { isRecord, listOf, numberOf, splitLines, textList, textOf } from "./text";

test("splitLines trims each line and drops blank ones", () => {
  assert.deepEqual(splitLines("  a \n\n b\n   \n c "), ["a", "b", "c"]);
  assert.deepEqual(splitLines(""), []);
});

test("isRecord accepts plain objects and rejects arrays, null and primitives", () => {
  assert.equal(isRecord({ a: 1 }), true);
  for (const value of [null, [], "x", 1, undefined]) {
    assert.equal(isRecord(value), false, String(value));
  }
});

test("listOf returns an array unchanged and anything else as an empty list", () => {
  assert.deepEqual(listOf([1, "a"]), [1, "a"]);
  for (const value of [null, undefined, "text", { length: 2 }]) {
    assert.deepEqual(listOf(value), []);
  }
});

test("textOf trims strings and turns any other type into an empty string", () => {
  assert.equal(textOf("  hi  "), "hi");
  for (const value of [42, null, undefined, ["x"], {}]) {
    assert.equal(textOf(value), "");
  }
});

test("textList accepts an array or a newline-separated string and drops empty items", () => {
  assert.deepEqual(textList([" a ", "", 3, "b"]), ["a", "b"]);
  assert.deepEqual(textList("a\n\n b "), ["a", "b"]);
  assert.deepEqual(textList(undefined), []);
});

test("numberOf rounds finite numbers and numeric strings, and gives null for anything else", () => {
  const cases: Array<[unknown, number | null]> = [
    [2.4, 2],
    [2.5, 3],
    ["7", 7],
    ["1.6", 2],
    [0, 0],
    ["soon", null],
    [Number.POSITIVE_INFINITY, null],
    [Number.NaN, null],
    [null, null],
    [undefined, null],
    [true, null],
  ];
  for (const [input, expected] of cases) {
    assert.equal(numberOf(input), expected, `numberOf(${JSON.stringify(input)})`);
  }
});
