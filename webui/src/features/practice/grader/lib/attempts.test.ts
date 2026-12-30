import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_TRAIL, nextTrail, summarizeTrail, trailFor } from "./attempts";

const QUESTION = "How would you de-escalate an angry customer?";
const ANSWER = "I would listen and offer a refund.";

test("a new answer on the same question adds a point (happy path)", () => {
  const previous = { score: 4, graded_question: QUESTION, graded_answer: "First try", attempts: [4] };
  assert.deepEqual(nextTrail(previous, { question: QUESTION, answer: ANSWER }, 6.5), [4, 6.5]);
});

test("regrading the same answer replaces its point, not adds one (regenerate rule)", () => {
  const previous = { score: 4, graded_question: QUESTION, graded_answer: ANSWER, attempts: [3, 4] };
  assert.deepEqual(nextTrail(previous, { question: QUESTION, answer: ANSWER }, 5), [3, 5]);
});

test("a different question starts a fresh trail (question rule)", () => {
  const previous = { score: 6.5, graded_question: "Another question", graded_answer: ANSWER, attempts: [2, 6.5] };
  assert.deepEqual(trailFor(previous, QUESTION), []);
  assert.deepEqual(nextTrail(previous, { question: QUESTION, answer: ANSWER }, 7), [7]);
});

test("a draft saved before trails existed counts as one attempt (backward compatible)", () => {
  const old = { score: 3, graded_question: QUESTION };
  assert.deepEqual(trailFor(old, QUESTION), [3]);
  assert.deepEqual(nextTrail(old, { question: QUESTION, answer: ANSWER }, 5), [3, 5]);
});

test("no earlier grade gives an empty trail (empty state)", () => {
  assert.deepEqual(trailFor(null, QUESTION), []);
  assert.deepEqual(trailFor(undefined, QUESTION), []);
  assert.deepEqual(nextTrail(null, { question: QUESTION, answer: ANSWER }, 2), [2]);
});

test("a grade saved without a question is never matched (error path)", () => {
  assert.deepEqual(trailFor({ score: 3 }, QUESTION), []);
});

test("invalid stored scores are dropped or clamped (bad data)", () => {
  const messy = { score: 5, graded_question: QUESTION, attempts: [Number.NaN, 12, -2, "x" as unknown as number, 7] };
  assert.deepEqual(trailFor(messy, QUESTION), [10, 0, 7]);
  const onlyBad = { score: 5, graded_question: QUESTION, attempts: ["x" as unknown as number] };
  assert.deepEqual(trailFor(onlyBad, QUESTION), [5]);
});

test("the trail keeps only the newest points (cap)", () => {
  const full = { score: 9, graded_question: QUESTION, graded_answer: "old", attempts: [1, 2, 3, 4, 5, 6] };
  const next = nextTrail(full, { question: QUESTION, answer: ANSWER }, 8);
  assert.equal(next.length, MAX_TRAIL);
  assert.deepEqual(next, [2, 3, 4, 5, 6, 8]);
});

test("summary gives latest, best and change from the try before (happy path)", () => {
  assert.deepEqual(summarizeTrail([3, 7.5, 6]), { latest: 6, best: 7.5, change: -1.5 });
});

test("summary with one point has no change (edge)", () => {
  assert.deepEqual(summarizeTrail([4]), { latest: 4, best: 4, change: undefined });
});

test("empty trail has no summary (empty state)", () => {
  assert.equal(summarizeTrail([]), null);
});
