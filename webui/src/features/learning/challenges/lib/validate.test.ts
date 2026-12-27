import assert from "node:assert/strict";
import { test } from "node:test";
import { clampCount, DEFAULT_CHALLENGES, isChallengeTime, isChallengeType, MAX_CHALLENGES, requireText, TOPIC_MAX } from "./validate";

test("requireText trims and returns the text", () => {
  assert.equal(requireText("  SQL joins  ", "Topic", TOPIC_MAX), "SQL joins");
});

test("requireText rejects an empty topic with a plain message (error path)", () => {
  assert.throws(() => requireText("   ", "Topic", TOPIC_MAX), /Topic is required\./);
});

test("requireText rejects text over the limit", () => {
  assert.throws(() => requireText("x".repeat(TOPIC_MAX + 1), "Topic", TOPIC_MAX), /200 characters or fewer/);
});

test("clampCount keeps the count between 1 and the maximum", () => {
  assert.equal(clampCount(0), 1);
  assert.equal(clampCount(99), MAX_CHALLENGES);
  assert.equal(clampCount(2.6), 3);
});

test("clampCount uses the default for missing or non-numeric values", () => {
  assert.equal(clampCount(undefined), DEFAULT_CHALLENGES);
  assert.equal(clampCount("3"), DEFAULT_CHALLENGES);
  assert.equal(clampCount(Number.NaN, 2), 2);
});

test("only the listed challenge types, levels and times are accepted", () => {
  assert.equal(isChallengeType("debug"), true);
  assert.equal(isChallengeType("guess"), false);
  assert.equal(isChallengeTime(60), true);
  assert.equal(isChallengeTime(45), false);
});
