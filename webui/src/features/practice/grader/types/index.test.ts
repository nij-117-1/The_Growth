// src/features/practice/grader/types/index.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { GradingResponseSchema, GraderFormSchema } from "./index";

const FORM = {
  question_asked: "How would you de-escalate an angry customer?",
  user_answer_text: "I would listen and offer a refund.",
};

test("fills defaults for an optional situation and goal (happy path)", () => {
  const parsed = GraderFormSchema.parse(FORM);
  assert.equal(parsed.scenario, "");
  assert.equal(parsed.target_objective, "");
  assert.equal(parsed.expected_level, "intermediate");
});

test("rejects a blank question (empty state error path)", () => {
  const result = GraderFormSchema.safeParse({ ...FORM, question_asked: "   " });
  assert.equal(result.success, false);
});

test("rejects an answer over 5000 characters (error path)", () => {
  const result = GraderFormSchema.safeParse({ ...FORM, user_answer_text: "x".repeat(5001) });
  assert.equal(result.success, false);
});

test("an older saved grade without top_fix still reads (compatibility)", () => {
  const old = {
    combined_analysis: "Summary",
    score: 4,
    detailed_feedback: "Be clearer.",
    is_target_met: false,
  };
  const parsed = GradingResponseSchema.parse(old);
  assert.equal(parsed.top_fix, undefined);
  assert.deepEqual(parsed.strengths, []);
  assert.equal(parsed.status, "success");
});

test("a grade with a score out of range is rejected (error path)", () => {
  const bad = { combined_analysis: "x", score: 12, detailed_feedback: "", is_target_met: true };
  assert.equal(GradingResponseSchema.safeParse(bad).success, false);
});
