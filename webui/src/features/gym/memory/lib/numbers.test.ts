import assert from "node:assert/strict";
import { test } from "node:test";
import { createRng } from "../../think/lib/rng";
import { makeDigits } from "./generate";
import { MAX_LEVEL, sizeFor } from "./levels";
import { scoreDigits } from "./score";

test("a numbers round is a seeded string of digits of the level's length", () => {
  for (const length of [1, 4, 8, 13]) {
    const digits = makeDigits(createRng(42), length);
    assert.match(digits, new RegExp(`^\\d{${length}}$`), `length ${length}`);
    assert.equal(makeDigits(createRng(42), length), digits, "same seed, same digits");
  }
  assert.equal(makeDigits(createRng(42), 0), "");
  assert.notEqual(makeDigits(createRng(1), 13), makeDigits(createRng(2), 13));
});

test("generated digits use every digit from 0 to 9, including zero", () => {
  const digits = makeDigits(createRng(9), 2000);
  for (let d = 0; d <= 9; d++) assert.ok(digits.includes(String(d)), `digit ${d} appears`);
});

test("each level's round is the size the level asks for, and typing it back scores full marks", () => {
  for (let level = 1; level <= MAX_LEVEL; level++) {
    const size = sizeFor("numbers", level);
    const digits = makeDigits(createRng(level * 101), size);
    assert.equal(digits.length, size, `level ${level} length`);
    const score = scoreDigits(digits, digits);
    assert.deepEqual([score.correct, score.total], [size, size], `level ${level} perfect recall`);
  }
});

const cases: Array<[string, string, number]> = [
  ["exact digits", "40712", 5],
  ["spaces between groups", "407 12", 5],
  ["dashes between groups", "407-12", 5],
  ["one wrong digit in the middle", "40912", 4],
  ["two digits swapped at the end", "40721", 3],
  ["nothing typed", "", 0],
  ["too short", "407", 3],
  ["letters only", "abc", 0],
];

test("digit recall marks each position, ignoring spaces and punctuation", () => {
  const expected = "40712";
  for (const [label, typed, correct] of cases) {
    const score = scoreDigits(expected, typed);
    assert.equal(score.total, expected.length, label);
    assert.equal(score.correct, correct, label);
  }
});

test("a missing leading zero is a miss, not a shift", () => {
  const score = scoreDigits("0712", "712");
  assert.equal(score.correct, 0);
  assert.deepEqual(score.marks.map((m) => m.ok), [false, false, false, false]);
});

test("the marks show which position was wrong", () => {
  const score = scoreDigits("40712", "40912");
  assert.deepEqual(score.marks.map((m) => m.ok), [true, true, false, true, true]);
  assert.equal(score.marks[2].expected, "7");
  assert.equal(score.marks[2].typed, "9");
});
