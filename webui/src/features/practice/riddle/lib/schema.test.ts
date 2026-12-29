// Checks the model output schemas: required fields and the order rule that puts reasoning before the verdict.
import test from "node:test";
import assert from "node:assert/strict";
import { riddleEvaluationOrder, riddleEvaluationOutput, riddleHintOutput, riddleOutput } from "./schema";

const validRiddle = {
  answer: "keyboard",
  riddle_text: "I have keys but open no locks.",
  solution: "**Answer:** keyboard",
  cognitive_trigger: "Reading a word as a thing.",
};

test("riddleOutput accepts a complete riddle", () => {
  assert.equal(riddleOutput.safeParse(validRiddle).success, true);
});

for (const field of ["answer", "riddle_text", "solution", "cognitive_trigger"] as const) {
  test(`riddleOutput rejects an empty ${field}`, () => {
    assert.equal(riddleOutput.safeParse({ ...validRiddle, [field]: "" }).success, false);
  });
}

test("riddleEvaluationOutput: a correct verdict with empty redirection is still valid", () => {
  const result = riddleEvaluationOutput.safeParse({ feedback: "Yes.", thought_redirection: "", is_correct: true });
  assert.equal(result.success, true);
});

test("riddleEvaluationOutput rejects a verdict that is not a boolean", () => {
  const result = riddleEvaluationOutput.safeParse({ feedback: "x", thought_redirection: "y", is_correct: "yes" });
  assert.equal(result.success, false);
});

test("riddleHintOutput rejects an empty hint", () => {
  assert.equal(riddleHintOutput.safeParse({ hint: "" }).success, false);
});

test("riddleEvaluationOrder: reasoning fields come first and the verdict is numeric", () => {
  assert.deepEqual(riddleEvaluationOrder.reasoning, ["feedback", "thought_redirection"]);
  assert.deepEqual(riddleEvaluationOrder.numeric, ["is_correct"]);
});
