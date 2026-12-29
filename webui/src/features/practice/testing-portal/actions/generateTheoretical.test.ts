/**
 * Tests for the theoretical generation Server Action. Only the input rules are checked here:
 * an invalid request must be refused before any model call, so no network or model is needed.
 * Run with: node /tmp/opencode/run-test.cjs src/features/practice/testing-portal/actions/generateTheoretical.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateTheoreticalAction } from "./generateTheoretical";

const VALID = {
  topic: "Microservices",
  question_type: "architectural",
  num_questions: 2,
  difficulty_level: "advanced",
  context_setting: "High-Tech Enterprise Interview",
  source_context: "",
  custom_instructions: "",
  past_questions: "",
};

test("an empty topic is refused with a readable message, before any model call", async () => {
  const result = await generateTheoreticalAction({ ...VALID, topic: "" });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error, "Invalid theoretical request: Topic is required");
});

test("a question count over the limit is refused with a readable message", async () => {
  const result = await generateTheoreticalAction({ ...VALID, num_questions: 9 });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /^Invalid theoretical request: /);
});

test("a missing context setting is refused, not passed to the model", async () => {
  // The form always sends this field, so only the refusal itself is asserted, not the wording.
  const { context_setting: _omitted, ...withoutContext } = VALID;
  const result = await generateTheoreticalAction(withoutContext as typeof VALID);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /^Invalid theoretical request: /);
});
