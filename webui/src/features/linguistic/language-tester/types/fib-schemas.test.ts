import { test } from "node:test";
import assert from "node:assert/strict";
import { ANSWER_MAX, EvaluationRequestSchema, FibFormSchema, FibResultSchema, TEXT_MAX } from "./index";

const validForm = {
  level: "B1",
  num_questions: 5,
  scenario: "At the pharmacy",
  user_details: "A retired teacher",
  custom_instructions: "",
};

test("the fill-in-the-blank form accepts a complete form and applies defaults", () => {
  const parsed = FibFormSchema.parse({ scenario: "Shopping", user_details: "A student" });
  assert.deepEqual(parsed, { level: "B1", num_questions: 5, scenario: "Shopping", user_details: "A student", custom_instructions: "" });
});

test("the form trims the scenario and rejects blank or missing text", () => {
  assert.equal(FibFormSchema.parse({ ...validForm, scenario: "  At the bank  " }).scenario, "At the bank");
  for (const scenario of ["", "   "]) {
    assert.equal(FibFormSchema.safeParse({ ...validForm, scenario }).success, false, JSON.stringify(scenario));
  }
  const { scenario: _omitted, ...withoutScenario } = validForm;
  assert.equal(FibFormSchema.safeParse(withoutScenario).success, false);
});

test("the form keeps the number of questions between 1 and 10", () => {
  const cases: [unknown, boolean][] = [
    [1, true],
    [10, true],
    [0, false],
    [11, false],
    [2.5, false],
    ["5", false],
  ];
  for (const [num_questions, ok] of cases) {
    assert.equal(FibFormSchema.safeParse({ ...validForm, num_questions }).success, ok, String(num_questions));
  }
});

test("the form rejects levels outside CEFR and accepts every CEFR level", () => {
  for (const level of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
    assert.equal(FibFormSchema.safeParse({ ...validForm, level }).success, true, level);
  }
  assert.equal(FibFormSchema.safeParse({ ...validForm, level: "D1" }).success, false);
});

test("the form rejects text longer than the limit", () => {
  const tooLong = "a".repeat(TEXT_MAX + 1);
  assert.equal(FibFormSchema.safeParse({ ...validForm, scenario: tooLong }).success, false);
  assert.equal(FibFormSchema.safeParse({ ...validForm, custom_instructions: "a".repeat(1001) }).success, false);
});

test("a saved result without progress or pair still loads", () => {
  const parsed = FibResultSchema.parse({
    questions: [{ sentence: "I ____ tea", correct_word: "drink" }],
  });
  assert.equal(parsed.progress, undefined);
  assert.equal(parsed.questions[0].hint, "");
  assert.equal(parsed.questions[0].context_clue, "");
});

test("a saved result with a damaged progress or pair is dropped rather than failing the load", () => {
  const parsed = FibResultSchema.parse({
    questions: [{ sentence: "I ____ tea", correct_word: "drink" }],
    pair: { native: 42 },
    level: "Z9",
    progress: { 0: "not an answer" },
  });
  assert.equal(parsed.pair, undefined);
  assert.equal(parsed.level, undefined);
  assert.equal(parsed.progress, undefined);
});

test("a saved result must have at least one question", () => {
  assert.equal(FibResultSchema.safeParse({ questions: [] }).success, false);
  assert.equal(FibResultSchema.safeParse({}).success, false);
});

test("per-question progress keeps the answer, evaluation and revealed flag", () => {
  const parsed = FibResultSchema.parse({
    questions: [{ sentence: "I ____ tea", correct_word: "drink" }],
    progress: {
      0: {
        answer: "drink",
        evaluation: { is_correct: true, status: "correct", feedback: "", improvement_tip: null },
        revealed: false,
      },
    },
  });
  assert.equal(parsed.progress?.[0].answer, "drink");
  assert.equal(parsed.progress?.[0].evaluation?.is_correct, true);
});

test("the grading request trims the answer and rejects empty or over-long answers", () => {
  const base = { sentence_context: "I ____ tea", correct_word: "drink" };
  assert.equal(EvaluationRequestSchema.parse({ ...base, user_answer: "  drink  " }).user_answer, "drink");
  assert.equal(EvaluationRequestSchema.safeParse({ ...base, user_answer: "   " }).success, false);
  assert.equal(EvaluationRequestSchema.safeParse({ ...base, user_answer: "a".repeat(ANSWER_MAX + 1) }).success, false);
  assert.equal(EvaluationRequestSchema.safeParse({ ...base, user_answer: "a".repeat(ANSWER_MAX) }).success, true);
});

test("the grading request rejects an empty correct word", () => {
  assert.equal(EvaluationRequestSchema.safeParse({ sentence_context: "I ____ tea", correct_word: " ", user_answer: "x" }).success, false);
});
