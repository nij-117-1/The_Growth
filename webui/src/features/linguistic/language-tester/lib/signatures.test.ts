import { test } from "node:test";
import assert from "node:assert/strict";
import { assessmentSchema, challengeSchema, checkSchema, evaluationSchema, fibSchema } from "./signatures";
import { parseOrThrow } from "./input";
import { AssessmentFormSchema, ChallengeFormSchema, FibResultSchema } from "../types";

const option = { A: "one", B: "two", C: "three", D: "four" };
const mcq = { id: "q1", text: "What is it?", options: option, explanation: "Because it is.", correct: "B" };

test("assessment schema accepts exactly the requested number of questions", () => {
  const schema = assessmentSchema(2);
  const base = { level_rationale: "Fits B1 vocabulary.", assessment_title: "Shopping" };
  assert.equal(schema.safeParse({ ...base, questions: [mcq, mcq] }).success, true);
  assert.equal(schema.safeParse({ ...base, questions: [mcq] }).success, false);
  assert.equal(schema.safeParse({ ...base, questions: [mcq, mcq, mcq] }).success, false);
});

test("assessment schema rejects a correct letter outside A to D and an empty option", () => {
  const schema = assessmentSchema(1);
  const base = { level_rationale: "Fits B1 vocabulary.", assessment_title: "Shopping" };
  assert.equal(schema.safeParse({ ...base, questions: [{ ...mcq, correct: "E" }] }).success, false);
  assert.equal(schema.safeParse({ ...base, questions: [{ ...mcq, options: { ...option, C: "" } }] }).success, false);
});

test("fill in the blank schema requires the blank to be shown in the sentence", () => {
  const schema = fibSchema(1);
  const item = (sentence: string) => ({ sentence, correct_word: "drink", hint: "h", context_clue: "c" });
  assert.equal(schema.safeParse({ questions: [item("I ____ tea")] }).success, true);
  assert.equal(schema.safeParse({ questions: [item("I drink tea")] }).success, false);
  assert.equal(schema.safeParse({ questions: [item("I _ tea")] }).success, false);
});

test("evaluation and check schemas accept only their listed statuses and verdicts", () => {
  const evaluation = { feedback: "Good.", improvement_tip: null, is_correct: true };
  for (const status of ["correct", "typo", "incorrect"]) {
    assert.equal(evaluationSchema.safeParse({ ...evaluation, status }).success, true, status);
  }
  assert.equal(evaluationSchema.safeParse({ ...evaluation, status: "maybe" }).success, false);

  const check = { feedback: "Nice.", corrected_version: null, improvement_tip: null };
  for (const verdict of ["correct", "close", "incorrect"]) {
    assert.equal(checkSchema.safeParse({ ...check, verdict }).success, true, verdict);
  }
  assert.equal(checkSchema.safeParse({ ...check, verdict: "perfect" }).success, false);
});

test("challenge schema caps the vocabulary list at 12 words", () => {
  const base = {
    challenge_instruction: "Translate the sentence.",
    source_text: "Hello there",
    correct_reference: "Bonjour",
    cultural_tip: null,
  };
  const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`);
  assert.equal(challengeSchema.safeParse({ ...base, vocabulary_highlights: words(12) }).success, true);
  assert.equal(challengeSchema.safeParse({ ...base, vocabulary_highlights: words(13) }).success, false);
});

test("form schemas fill in defaults and reject out-of-range counts", () => {
  const parsed = AssessmentFormSchema.parse({ scenario: "At the pharmacy", user_details: "A nurse" });
  assert.deepEqual(
    { level: parsed.level, num_questions: parsed.num_questions, custom_instructions: parsed.custom_instructions },
    { level: "B1", num_questions: 5, custom_instructions: "" },
  );
  const base = { scenario: "At the pharmacy", user_details: "A nurse" };
  assert.equal(AssessmentFormSchema.safeParse({ ...base, num_questions: 0 }).success, false);
  assert.equal(AssessmentFormSchema.safeParse({ ...base, num_questions: 11 }).success, false);
  assert.equal(AssessmentFormSchema.safeParse({ ...base, level: "D1" }).success, false);
});

test("form schema trims text and refuses blank or overlong situations", () => {
  const base = { user_details: "A nurse" };
  assert.equal(AssessmentFormSchema.parse({ ...base, scenario: "  Hotel  " }).scenario, "Hotel");
  assert.equal(AssessmentFormSchema.safeParse({ ...base, scenario: "   " }).success, false);
  assert.equal(AssessmentFormSchema.safeParse({ ...base, scenario: "x".repeat(501) }).success, false);
});

test("challenge form defaults the direction to random", () => {
  const parsed = ChallengeFormSchema.parse({ scenario: "Asking for directions", user_persona: "A tourist in a hurry" });
  assert.equal(parsed.direction, "random");
  assert.equal(ChallengeFormSchema.safeParse({ scenario: "x", user_persona: "y", direction: "other" }).success, false);
});

test("an old saved fill-in result without progress still loads", () => {
  const parsed = FibResultSchema.parse({ questions: [{ sentence: "I ____ tea", correct_word: "drink" }], progress: "broken" });
  assert.equal(parsed.progress, undefined);
  assert.equal(parsed.questions[0].hint, "");
});

test("parseOrThrow returns the parsed value or throws the given message", () => {
  assert.deepEqual(parseOrThrow(AssessmentFormSchema, { scenario: "Hotel", user_details: "A nurse" }, "bad").num_questions, 5);
  assert.throws(() => parseOrThrow(AssessmentFormSchema, { scenario: "" }, "Check the form and try again."), {
    message: "Check the form and try again.",
  });
});
