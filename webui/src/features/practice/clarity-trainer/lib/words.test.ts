import { test } from "node:test";
import assert from "node:assert/strict";
import { countWords, SPEAKING_WORDS_PER_SECOND, targetWords } from "./words";

test("countWords: counts words separated by any whitespace", () => {
  const cases: [string, number][] = [
    ["Ship it today", 3],
    ["one\ttwo\nthree   four", 4],
    ["  padded   with spaces  ", 3],
    ["Punctuation, stays attached.", 3],
  ];
  for (const [text, expected] of cases) {
    assert.equal(countWords(text), expected, JSON.stringify(text));
  }
});

test("countWords: empty and whitespace-only text is zero words", () => {
  for (const text of ["", "   ", "\n\t "]) {
    assert.equal(countWords(text), 0, JSON.stringify(text));
  }
});

test("targetWords: converts seconds to words at the speaking pace", () => {
  assert.equal(SPEAKING_WORDS_PER_SECOND, 2.5);
  const cases: [number, number][] = [
    [30, 75],
    [60, 150],
    [90, 225],
    [120, 300],
    [0, 0],
  ];
  for (const [seconds, expected] of cases) {
    assert.equal(targetWords(seconds), expected, `${seconds}s`);
  }
});

test("targetWords: rounds to a whole number of words", () => {
  assert.equal(targetWords(1), 3); // 2.5 rounds up
  assert.equal(targetWords(3), 8); // 7.5 rounds up
  assert.equal(Number.isInteger(targetWords(47)), true);
});
