// Checks the model output schemas and the field order the evaluator must follow.
import test from "node:test";
import assert from "node:assert/strict";
import {
  puzzleEvaluationOrder,
  puzzleEvaluationOutput,
  puzzleHintOutput,
  puzzleOutput,
} from "./schema";

const validPuzzle = {
  answer: "clock",
  puzzler_persona: "A tired night watchman.",
  puzzle_text: "What has hands but cannot clap?",
  solution: "**Answer:** clock",
  cognitive_trigger: "Read the clue literally.",
};

const validEvaluation = {
  evaluation_feedback: "Close, but you missed the second clue.",
  hint_redirection: "Re-read the second clue.",
  metacognitive_prompt: "What did you assume first?",
  is_correct: false,
  accuracy_score: 0.4,
};

test("puzzleOutput accepts a complete puzzle", () => {
  assert.equal(puzzleOutput.safeParse(validPuzzle).success, true);
});

test("puzzleOutput rejects each required text field when it is empty or missing", () => {
  for (const field of Object.keys(validPuzzle) as (keyof typeof validPuzzle)[]) {
    assert.equal(puzzleOutput.safeParse({ ...validPuzzle, [field]: "" }).success, false, `empty ${field}`);
    const { [field]: _removed, ...rest } = validPuzzle;
    assert.equal(puzzleOutput.safeParse(rest).success, false, `missing ${field}`);
  }
});

test("puzzleEvaluationOutput: accuracy_score must be between 0 and 1 inclusive", () => {
  const cases: [number, boolean][] = [
    [-0.01, false],
    [0, true],
    [0.5, true],
    [1, true],
    [1.01, false],
  ];
  for (const [score, ok] of cases) {
    assert.equal(
      puzzleEvaluationOutput.safeParse({ ...validEvaluation, accuracy_score: score }).success,
      ok,
      `score ${score}`,
    );
  }
});

test("puzzleEvaluationOutput: is_correct must be a boolean, not a string", () => {
  assert.equal(puzzleEvaluationOutput.safeParse({ ...validEvaluation, is_correct: "true" }).success, false);
});

test("puzzleEvaluationOutput: hint_redirection may be empty (a correct answer gets no hint)", () => {
  assert.equal(puzzleEvaluationOutput.safeParse({ ...validEvaluation, hint_redirection: "" }).success, true);
});

test("puzzleHintOutput requires a non-empty hint", () => {
  assert.equal(puzzleHintOutput.safeParse({ hint: "Think about time." }).success, true);
  assert.equal(puzzleHintOutput.safeParse({ hint: "" }).success, false);
});

test("puzzleEvaluationOrder lists every evaluation field exactly once", () => {
  const expected = Object.keys(puzzleEvaluationOutput.shape).sort();
  const listed = [...puzzleEvaluationOrder.reasoning, ...puzzleEvaluationOrder.numeric].sort();
  assert.deepEqual(listed, expected);
});

test("puzzleEvaluationOrder: reasoning fields come before the verdict and score fields", () => {
  const { reasoning, numeric } = puzzleEvaluationOrder;
  assert.deepEqual(numeric, ["is_correct", "accuracy_score"]);
  assert.ok(reasoning.every((field) => !numeric.includes(field)));
});
