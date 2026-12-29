import { test } from "node:test";
import assert from "node:assert/strict";
import { parseOrThrow } from "./input";
import { EVALUATION_ORDER, evaluationSchema, fibSchema } from "./signatures";
import { FibFormSchema } from "../types";

const sentence = (text: string) => ({ sentence: text, correct_word: "drink", hint: "a hint", context_clue: "I drink tea." });

test("the generated sentences must match the requested count", () => {
  const schema = fibSchema(2);
  assert.equal(schema.safeParse({ questions: [sentence("I ____ tea."), sentence("We ____ milk.")] }).success, true);
  assert.equal(schema.safeParse({ questions: [sentence("I ____ tea.")] }).success, false, "too few");
  assert.equal(schema.safeParse({ questions: [sentence("I ____ tea."), sentence("We ____ milk."), sentence("You ____ it.")] }).success, false, "too many");
});

test("each generated sentence must show a blank of at least three underscores", () => {
  const schema = fibSchema(1);
  const cases: [string, boolean][] = [
    ["I ____ tea.", true],
    ["I ___ tea.", true],
    ["I __ tea.", false],
    ["I drink tea.", false],
  ];
  for (const [text, ok] of cases) {
    assert.equal(schema.safeParse({ questions: [sentence(text)] }).success, ok, text);
  }
});

test("generated fields have size limits and a non-empty correct word", () => {
  const schema = fibSchema(1);
  assert.equal(schema.safeParse({ questions: [{ ...sentence("I ____ tea."), correct_word: "" }] }).success, false);
  assert.equal(schema.safeParse({ questions: [{ ...sentence("I ____ tea."), hint: "x".repeat(301) }] }).success, false);
  assert.equal(schema.safeParse({ questions: [{ ...sentence("I ____ tea."), sentence: "____" }] }).success, false, "sentence shorter than 5 characters");
});

test("the grading result accepts the three statuses and a null improvement tip", () => {
  for (const status of ["correct", "typo", "incorrect"] as const) {
    const parsed = evaluationSchema.safeParse({ feedback: "Good.", improvement_tip: null, is_correct: status === "correct", status });
    assert.equal(parsed.success, true, status);
  }
  assert.equal(evaluationSchema.safeParse({ feedback: "Good.", improvement_tip: null, is_correct: true, status: "maybe" }).success, false);
});

test("the grading result needs non-empty feedback", () => {
  assert.equal(evaluationSchema.safeParse({ feedback: "", improvement_tip: null, is_correct: false, status: "incorrect" }).success, false);
});

test("the grader writes reasoning fields before the verdict fields", () => {
  assert.deepEqual(EVALUATION_ORDER.reasoning, ["feedback", "improvement_tip"]);
  assert.deepEqual(EVALUATION_ORDER.numeric, ["is_correct", "status"]);
});

test("parseOrThrow returns the parsed value on success", () => {
  const value = parseOrThrow(FibFormSchema, { scenario: "Shopping", user_details: "A student" }, "Check the form.");
  assert.equal(value.scenario, "Shopping");
  assert.equal(value.num_questions, 5);
});

test("parseOrThrow throws the given message, not the zod detail, when input is invalid", () => {
  assert.throws(
    () => parseOrThrow(FibFormSchema, { scenario: "", user_details: "x" }, "Check the form and try again."),
    { message: "Check the form and try again." },
  );
  assert.throws(() => parseOrThrow(FibFormSchema, null, "Check the form and try again."), { message: "Check the form and try again." });
});
