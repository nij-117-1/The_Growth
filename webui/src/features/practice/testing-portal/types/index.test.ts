/**
 * Tests for the Testing Portal form schemas (the rules the forms and server actions share).
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/testing-portal/types/index.test.ts')"
 *
 * The forms store drafts per user and per skill in the session layer, not in these schemas,
 * so the skill rule is covered by the sessions tests, not here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AnswerFormSchema,
  AnswerResponseSchema,
  McqFormSchema,
  SolverFormSchema,
  optionLetters,
} from "./index";

const messages = (result: { success: boolean; error?: { issues: { message: string }[] } }): string[] =>
  result.success ? [] : (result.error?.issues ?? []).map((issue) => issue.message);

const paths = (result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }): string[] =>
  result.success ? [] : (result.error?.issues ?? []).map((issue) => issue.path.map(String).join("."));

const VALID_MCQ = {
  topic: "  Python Concurrency  ",
  question_type: "practical",
  num_questions: 3,
  difficulty_level: "advanced",
  context_setting: "Backend interview",
  custom_instructions: "",
  past_questions: "",
};

test("MCQ form: a complete request passes and the topic is trimmed", () => {
  const result = McqFormSchema.safeParse(VALID_MCQ);
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.topic, "Python Concurrency");
});

test("MCQ form: an empty topic gives a plain message (empty state)", () => {
  const result = McqFormSchema.safeParse({ ...VALID_MCQ, topic: "   " });
  assert.equal(result.success, false);
  assert.deepEqual(messages(result), ["Topic is required"]);
});

test("MCQ form: more questions than the slider allows is rejected (error path)", () => {
  const result = McqFormSchema.safeParse({ ...VALID_MCQ, num_questions: 11 });
  assert.equal(result.success, false);
  assert.deepEqual(paths(result), ["num_questions"]);
});

test("Solver form: a question with all its options passes and keeps the guess", () => {
  const result = SolverFormSchema.safeParse({
    question: "Which HTTP method is safe?",
    context: "",
    option_count: 4,
    options: { A: "POST", B: "GET", C: "PATCH", D: "CONNECT" },
    user_choice: "B",
    has_image: false,
  });
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.user_choice, "B");
});

test("Solver form: no question and no screenshot gives a plain message (empty state)", () => {
  const result = SolverFormSchema.safeParse({
    question: "",
    option_count: 2,
    options: { A: "x", B: "y" },
    has_image: false,
  });
  assert.equal(result.success, false);
  assert.ok(messages(result).includes("Paste or type the question"));
});

test("Solver form: a screenshot alone is enough, so the fields may stay empty", () => {
  const result = SolverFormSchema.safeParse({
    question: "",
    option_count: 4,
    options: { A: "", B: "", C: "", D: "" },
    has_image: true,
  });
  assert.equal(result.success, true);
});

test("Solver form: a missing option in use is reported on that option (error path)", () => {
  const result = SolverFormSchema.safeParse({
    question: "Pick one",
    option_count: 3,
    options: { A: "one", B: "two", C: "" },
    has_image: false,
  });
  assert.equal(result.success, false);
  assert.deepEqual(paths(result), ["options.C"]);
  assert.deepEqual(messages(result), ["Option C is required"]);
});

test("Solver form: a guess outside the options in use is rejected", () => {
  const result = SolverFormSchema.safeParse({
    question: "Pick one",
    option_count: 4,
    options: { A: "a", B: "b", C: "c", D: "d" },
    user_choice: "E",
    has_image: false,
  });
  assert.equal(result.success, false);
  assert.deepEqual(messages(result), ["Pick one of the options listed"]);
});

test("optionLetters gives A onwards for the chosen count", () => {
  assert.deepEqual(optionLetters(2), ["A", "B"]);
  assert.deepEqual(optionLetters(6), ["A", "B", "C", "D", "E", "F"]);
});

test("Expert answer form: an empty question gives a plain message (empty state)", () => {
  const result = AnswerFormSchema.safeParse({
    question: "",
    context: "Job interview",
    difficulty: "Expert",
  });
  assert.equal(result.success, false);
  assert.deepEqual(messages(result), ["Question is required"]);
});

test("Expert answer form: the response format defaults to bullet points", () => {
  const result = AnswerFormSchema.safeParse({
    question: "How would you design a rate limiter?",
    context: "Job interview",
    difficulty: "Expert",
  });
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.response_format, "bullet_points");
});

test("Expert answer result: an answer saved without a question still parses (older saves)", () => {
  const result = AnswerResponseSchema.safeParse({ answer_text: "Old answer.", key_concepts_covered: ["Caching"] });
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.question, undefined);
});

test("Expert answer result: the question the answer responds to is kept", () => {
  const result = AnswerResponseSchema.safeParse({
    answer_text: "New answer.",
    key_concepts_covered: [],
    question: "How would you design a rate limiter?",
  });
  assert.equal(result.success, true);
  if (result.success) assert.equal(result.data.question, "How would you design a rate limiter?");
});
