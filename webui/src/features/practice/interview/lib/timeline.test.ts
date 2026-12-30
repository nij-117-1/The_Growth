/**
 * Tests for the question strip in the session header.
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/practice/interview/lib/timeline.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { questionTimeline } from "./timeline";

test("marks answered questions with their score and the next one as current", () => {
  assert.deepEqual(questionTimeline(4, [6.5, 8], true), [
    { number: 1, state: "scored", score: 6.5 },
    { number: 2, state: "scored", score: 8 },
    { number: 3, state: "current" },
    { number: 4, state: "upcoming" },
  ]);
});

test("has no current question once the interview has ended", () => {
  const steps = questionTimeline(3, [5], false);
  assert.deepEqual(
    steps.map((step) => step.state),
    ["scored", "upcoming", "upcoming"]
  );
});

test("a new interview starts with the first question current", () => {
  assert.equal(questionTimeline(2, [], true)[0].state, "current");
});

test("returns nothing for a missing or zero total and caps the count at 50", () => {
  assert.deepEqual(questionTimeline(0, [], true), []);
  assert.equal(questionTimeline(500, [], true).length, 50);
  assert.equal(questionTimeline(3.9, [], true).length, 3);
});
