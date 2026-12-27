// src/features/practice/grader/lib/compare.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { previousScoreFor } from "./compare";

const QUESTION = "How would you de-escalate an angry customer?";

test("returns the last score for the same question (happy path)", () => {
  assert.equal(previousScoreFor({ score: 6.5, graded_question: QUESTION }, QUESTION), 6.5);
});

test("does not compare a grade for a different question (question rule)", () => {
  assert.equal(previousScoreFor({ score: 6.5, graded_question: "Another question" }, QUESTION), undefined);
});

test("no earlier grade means no previous score (empty state)", () => {
  assert.equal(previousScoreFor(null, QUESTION), undefined);
  assert.equal(previousScoreFor(undefined, QUESTION), undefined);
});

test("a grade saved without a question is never matched (error path)", () => {
  assert.equal(previousScoreFor({ score: 3 }, QUESTION), undefined);
});
