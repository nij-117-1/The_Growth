import { test } from "node:test";
import assert from "node:assert/strict";
import { estimateSecondsLeft, formatDuration, SAMPLE_TEXTS, wordCount } from "./follow";

test("wordCount ignores blank passages and extra spaces", () => {
  assert.equal(wordCount(["one two  three", "   ", "four"]), 4);
  assert.equal(wordCount([]), 0);
});

test("estimateSecondsLeft counts only the passages not yet read", () => {
  const parts = ["a b c", "d e f", "g h i"];
  // 6 words at 150 words a minute is 2.4 seconds.
  assert.equal(estimateSecondsLeft(parts, 1, 1), 2);
  assert.equal(estimateSecondsLeft(parts, 0, 1), 4);
});

test("estimateSecondsLeft is shorter at a higher speed", () => {
  const parts = [Array(150).fill("word").join(" ")];
  assert.equal(estimateSecondsLeft(parts, 0, 1), 60);
  assert.equal(estimateSecondsLeft(parts, 0, 2), 30);
});

test("estimateSecondsLeft returns 0 when nothing is left or the speed is invalid", () => {
  assert.equal(estimateSecondsLeft(["a b"], 1, 1), 0);
  assert.equal(estimateSecondsLeft(["a b"], 0, 0), 0);
  assert.equal(estimateSecondsLeft(["a b"], 0, Number.NaN), 0);
});

test("formatDuration shows seconds, minutes and minutes with seconds", () => {
  assert.equal(formatDuration(0), "0 s");
  assert.equal(formatDuration(45), "45 s");
  assert.equal(formatDuration(60), "1 min");
  assert.equal(formatDuration(65), "1 min 5 s");
  assert.equal(formatDuration(-3), "0 s");
});

test("every sample text is short enough to read aloud in the box", () => {
  for (const sample of SAMPLE_TEXTS) {
    assert.ok(sample.title.length > 0);
    assert.ok(sample.text.length > 0 && sample.text.length < 4000);
  }
});
