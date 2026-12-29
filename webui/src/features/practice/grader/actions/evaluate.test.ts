// src/features/practice/grader/actions/evaluate.test.ts
// Tests only the input checks that run before any model call. No model or network is used.
import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateSubmissionAction, evaluateTheoreticalAnswerAction } from "./evaluate";
import { MAX_IMAGE_BYTES } from "../lib/image";

const BASE = {
  scenario: "A customer's order arrived three days late.",
  question_asked: "How would you de-escalate an angry customer?",
  target_objective: "Calm the customer and offer a fix.",
  expected_level: "intermediate",
  user_answer_text: "I would listen first and then offer a refund.",
};

/** A File whose reported size is `size`, without allocating that many bytes. */
function imageOfSize(type: string, size: number): File {
  const file = new File(["x"], "answer.png", { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

test("rejects an unknown expected level before any model call (invalid input)", async () => {
  const result = await evaluateSubmissionAction({ ...BASE, expected_level: "   ", image: null });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, "Invalid expected level");
});

test("rejects a submission with no text and no image (empty state)", async () => {
  const result = await evaluateSubmissionAction({ ...BASE, user_answer_text: "   ", image: null });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, "Provide either an answer or an image to grade.");
});

test("rejects a file that is not an image (invalid input)", async () => {
  const pdf = imageOfSize("application/pdf", 100);
  const result = await evaluateSubmissionAction({ ...BASE, user_answer_text: "", image: pdf });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, "File must be an image.");
});

test("rejects an image over the 8 MB limit (boundary)", async () => {
  const big = imageOfSize("image/png", MAX_IMAGE_BYTES + 1);
  const result = await evaluateSubmissionAction({ ...BASE, user_answer_text: "", image: big });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /8 MB/);
});

test("the theoretical-answer action applies the same checks (shared rule)", async () => {
  const result = await evaluateTheoreticalAnswerAction({ ...BASE, user_answer_text: "", image: null });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, "Provide either an answer or an image to grade.");
});

test("an empty image file counts as no image (empty state)", async () => {
  const empty = imageOfSize("image/png", 0);
  const result = await evaluateSubmissionAction({ ...BASE, user_answer_text: "", image: empty });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, "Provide either an answer or an image to grade.");
});
