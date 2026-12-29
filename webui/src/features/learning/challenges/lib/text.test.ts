import assert from "node:assert/strict";
import { test } from "node:test";
import { isRecord, listOf, numberOf, seedId, splitLines, textList, textOf, variationSeed } from "./text";

test("splitLines trims each line and drops blank ones", () => {
  const cases: Array<[string, string[]]> = [
    ["", []],
    ["  \n \n", []],
    ["one", ["one"]],
    ["  first  \n\nsecond\r\n  third  ", ["first", "second", "third"]],
  ];
  for (const [input, expected] of cases) {
    assert.deepEqual(splitLines(input), expected, `input: ${JSON.stringify(input)}`);
  }
});

test("isRecord accepts plain objects only", () => {
  const cases: Array<[unknown, boolean]> = [
    [{ a: 1 }, true],
    [{}, true],
    [null, false],
    [undefined, false],
    [[1, 2], false],
    ["text", false],
    [42, false],
  ];
  for (const [value, expected] of cases) {
    assert.equal(isRecord(value), expected, `value: ${String(value)}`);
  }
});

test("listOf returns arrays and empties anything else", () => {
  assert.deepEqual(listOf(["a", 1]), ["a", 1]);
  for (const value of [undefined, null, "a,b", { 0: "a" }, 3]) {
    assert.deepEqual(listOf(value), [], `value: ${String(value)}`);
  }
});

test("textOf trims strings and gives empty text for anything else", () => {
  assert.equal(textOf("  Hello  "), "Hello");
  for (const value of [undefined, null, 7, ["a"], {}]) {
    assert.equal(textOf(value), "", `value: ${String(value)}`);
  }
});

test("textList accepts an array or a newline-separated string", () => {
  assert.deepEqual(textList(["  a ", "", 3, " b"]), ["a", "b"]);
  assert.deepEqual(textList("  first\n\nsecond  "), ["first", "second"]);
  assert.deepEqual(textList(undefined), []);
  assert.deepEqual(textList({ a: "x" }), []);
});

test("numberOf rounds finite numbers and numeric strings, and returns null otherwise", () => {
  const cases: Array<[unknown, number | null]> = [
    [12.4, 12],
    [12.5, 13],
    ["30", 30],
    [" 7.6 ", 8],
    [0, 0],
    ["", null],
    ["abc", null],
    [Number.NaN, null],
    [Number.POSITIVE_INFINITY, null],
    [undefined, null],
    [null, null],
    [{}, null],
  ];
  for (const [value, expected] of cases) {
    assert.equal(numberOf(value), expected, `value: ${String(value)}`);
  }
});

test("seedId returns the requested length of upper-case hex", () => {
  for (const length of [0, 1, 8, 32]) {
    const seed = seedId(length);
    assert.equal(seed.length, length);
    assert.match(seed, /^[0-9A-F]*$/);
  }
});

test("variationSeed is a base-36 time, a dash and eight lower-case hex characters", () => {
  const seed = variationSeed();
  assert.match(seed, /^[0-9a-z]+-[0-9a-f]{8}$/);
  assert.notEqual(variationSeed(), variationSeed(), "two seeds in a row should differ");
});
