// src/features/practice/grader/lib/schema.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { gradingOrder, gradingOutput } from "./schema";

const VALID = {
  combined_analysis: "The answer listens and offers a fix.",
  strengths: ["Calm tone"],
  weaknesses: ["No apology"],
  detailed_feedback: "- Acknowledge the delay first.",
  top_fix: "Say sorry before the refund.",
  improved_answer: "I am sorry your order is late. I can refund it today.",
  score: 7,
  is_target_met: true,
};

test("accepts a complete model answer (happy path)", () => {
  assert.equal(gradingOutput.safeParse(VALID).success, true);
});

test("rejects a score above 10 (error path)", () => {
  assert.equal(gradingOutput.safeParse({ ...VALID, score: 11 }).success, false);
});

test("rejects an empty top fix, so the one thing to fix is always given (error path)", () => {
  assert.equal(gradingOutput.safeParse({ ...VALID, top_fix: "" }).success, false);
});

test("rejects more than 10 strengths (error path)", () => {
  const strengths = Array.from({ length: 11 }, (_, i) => `point ${i}`);
  assert.equal(gradingOutput.safeParse({ ...VALID, strengths }).success, false);
});

test("writes reasoning fields before the score and verdict (ordering rule)", () => {
  assert.deepEqual(gradingOrder.numeric, ["score", "is_target_met"]);
  assert.ok(gradingOrder.reasoning.includes("improved_answer"));
  assert.ok(gradingOrder.reasoning.includes("top_fix"));
  // The schema's key order is the order the model writes: every text field before score and verdict.
  const keys = Object.keys(gradingOutput.shape);
  assert.ok(keys.indexOf("improved_answer") < keys.indexOf("score"));
  assert.ok(keys.indexOf("combined_analysis") < keys.indexOf("is_target_met"));
});
