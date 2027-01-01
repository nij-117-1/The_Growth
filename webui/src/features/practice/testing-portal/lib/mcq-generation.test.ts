/**
 * Tests for the MCQ generator's rules: the model output schema, the form defaults and limits,
 * and the action's input check. No model is called: the action rejects bad input before any AI call.
 * Run from webui/ with:
 *   node /tmp/opencode/run-test.cjs src/features/practice/testing-portal/lib/mcq-generation.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mcqOutput } from "./generation";
import { McqFormSchema, McqItemSchema, McqResponseSchema } from "../types";
import { generateMcqAction } from "../actions/generateMcq";

const question = (overrides: Record<string, unknown> = {}) => ({
  question_text: "Which keyword declares a constant in JavaScript?",
  options: { A: "var", B: "let", C: "const", D: "static" },
  correct_answer: "C",
  explanation: "const creates a binding that cannot be reassigned, so it is the constant form.",
  hint: "Think about which keyword makes a name that cannot be reassigned.",
  ...overrides,
});

const VALID_FORM = {
  topic: "JavaScript basics",
  question_type: "recall",
  num_questions: 2,
  difficulty_level: "beginner",
  context_setting: "Course quiz",
  custom_instructions: "",
  past_questions: "",
};

test("model output with exactly the requested number of questions passes (happy path)", () => {
  const parsed = mcqOutput(2).parse({ questions: [question(), question()] });
  assert.equal(parsed.questions.length, 2);
});

test("model output with the wrong number of questions is rejected (boundary)", () => {
  for (const [count, given] of [[2, 1], [2, 3], [1, 0]] as const) {
    const questions = Array.from({ length: given }, () => question());
    assert.equal(mcqOutput(count).safeParse({ questions }).success, false, `asked ${count}, got ${given}`);
  }
});

test("the correct answer must be one of A to D (invalid input)", () => {
  for (const bad of ["E", "a", "", "AB"]) {
    const result = mcqOutput(1).safeParse({ questions: [question({ correct_answer: bad })] });
    assert.equal(result.success, false, `correct_answer ${JSON.stringify(bad)} should be rejected`);
  }
});

test("each option A to D must be present and non-empty (invalid input)", () => {
  const missing = { options: { A: "var", B: "let", C: "const" } };
  const empty = { options: { A: "var", B: "let", C: "const", D: "" } };
  assert.equal(mcqOutput(1).safeParse({ questions: [question(missing)] }).success, false);
  assert.equal(mcqOutput(1).safeParse({ questions: [question(empty)] }).success, false);
});

test("explanation length limits: at least 10 and at most 600 characters (boundary)", () => {
  const cases: [string, boolean][] = [
    ["x".repeat(9), false],
    ["x".repeat(10), true],
    ["x".repeat(600), true],
    ["x".repeat(601), false],
  ];
  for (const [explanation, ok] of cases) {
    const result = mcqOutput(1).safeParse({ questions: [question({ explanation })] });
    assert.equal(result.success, ok, `explanation length ${explanation.length}`);
  }
});

test("question text needs at least 5 characters (boundary)", () => {
  assert.equal(mcqOutput(1).safeParse({ questions: [question({ question_text: "Why?" })] }).success, false);
  assert.equal(mcqOutput(1).safeParse({ questions: [question({ question_text: "Why?!" })] }).success, true);
});

test("a saved set without explanations loads with an empty explanation (older data)", () => {
  const { explanation: _omitted, ...old } = question();
  const item = McqItemSchema.parse(old);
  assert.equal(item.explanation, "");
});

test("a response with no status defaults to success", () => {
  const parsed = McqResponseSchema.parse({ questions: [question()] });
  assert.equal(parsed.status, "success");
});

test("form defaults: question type, difficulty and count fill in when left out", () => {
  const parsed = McqFormSchema.parse({ topic: "Sorting", context_setting: "Interview" });
  assert.equal(parsed.question_type, "academic");
  assert.equal(parsed.difficulty_level, "intermediate");
  assert.equal(parsed.num_questions, 3);
  assert.equal(parsed.custom_instructions, "");
  assert.equal(parsed.past_questions, "");
});

test("form limits: the question count must be a whole number from 1 to 10 (boundary)", () => {
  const withCount = (num_questions: number) => McqFormSchema.safeParse({ ...VALID_FORM, num_questions }).success;
  assert.equal(withCount(0), false);
  assert.equal(withCount(1), true);
  assert.equal(withCount(10), true);
  assert.equal(withCount(11), false);
  assert.equal(withCount(2.5), false);
});

test("the action rejects an empty topic before any model call (empty state)", async () => {
  const result = await generateMcqAction({ ...VALID_FORM, topic: "   " });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /^Invalid MCQ request: Topic is required/);
});

test("the action rejects an out-of-range count with a readable message (error path)", async () => {
  const result = await generateMcqAction({ ...VALID_FORM, num_questions: 99 });
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.error, /^Invalid MCQ request:/);
});
