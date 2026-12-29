// Tests for the model output schemas: the bounds the coach and the evaluator must respect.
import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluationOrder, evaluationOutput, reviewOrder, reviewOutput } from "./schema";

const validReview = {
  tactics_used: ["anchoring"],
  what_worked: ["Named the number first"],
  what_to_change: ["Soften the ultimatum"],
  suggested_rewrite: "Could we open at 1,800 and talk about term?",
  coach_message: "Good instinct to anchor. Keep it open.",
  effectiveness_rating: 7,
};

const reviewCases: [string, Record<string, unknown>, boolean][] = [
  ["a complete review", {}, true],
  ["rating at the lower bound 1", { effectiveness_rating: 1 }, true],
  ["rating at the upper bound 10", { effectiveness_rating: 10 }, true],
  ["rating 0", { effectiveness_rating: 0 }, false],
  ["rating 11", { effectiveness_rating: 11 }, false],
  ["rating with a decimal", { effectiveness_rating: 6.5 }, false],
  ["three what_worked items", { what_worked: ["a", "b", "c"] }, true],
  ["four what_worked items", { what_worked: ["a", "b", "c", "d"] }, false],
  ["twelve tactics", { tactics_used: Array.from({ length: 12 }, (_, i) => `t${i}`) }, true],
  ["thirteen tactics", { tactics_used: Array.from({ length: 13 }, (_, i) => `t${i}`) }, false],
  ["a coach message of exactly 600 characters", { coach_message: "x".repeat(600) }, true],
  ["a coach message of 601 characters", { coach_message: "x".repeat(601) }, false],
  ["an empty rewrite", { suggested_rewrite: "" }, false],
  ["an empty coach message", { coach_message: "" }, false],
];

for (const [label, overrides, ok] of reviewCases) {
  test(`reviewOutput accepts ${label}: ${ok}`, () => {
    assert.equal(reviewOutput.safeParse({ ...validReview, ...overrides }).success, ok);
  });
}

test("reviewOrder puts the reasoning fields before the rating", () => {
  assert.deepEqual(reviewOrder.numeric, ["effectiveness_rating"]);
  assert.equal(reviewOrder.reasoning.at(-1), "coach_message");
});

const validEvaluation = {
  moments: [],
  strengths: [],
  areas_for_improvement: [],
  key_takeaways: [],
  suggested_resources: [],
  scores_by_category: {
    preparation: 5,
    communication: 5,
    strategy: 5,
    listening: 5,
    problem_solving: 5,
    flexibility: 5,
  },
  overall_score: 50,
};

const evaluationCases: [string, Record<string, unknown>, boolean][] = [
  ["a complete evaluation", {}, true],
  ["overall score 0", { overall_score: 0 }, true],
  ["overall score 100", { overall_score: 100 }, true],
  ["overall score 101", { overall_score: 101 }, false],
  ["overall score -1", { overall_score: -1 }, false],
  ["a category score of 11", { scores_by_category: { ...validEvaluation.scores_by_category, strategy: 11 } }, false],
  ["a category score of -1", { scores_by_category: { ...validEvaluation.scores_by_category, listening: -1 } }, false],
  ["a missing category", { scores_by_category: { preparation: 5 } }, false],
  ["four moments", { moments: Array.from({ length: 4 }, () => ({ you_said: "a", try_instead: "b", why: "c" })) }, false],
  ["three moments", { moments: Array.from({ length: 3 }, () => ({ you_said: "a", try_instead: "b", why: "c" })) }, true],
];

for (const [label, overrides, ok] of evaluationCases) {
  test(`evaluationOutput accepts ${label}: ${ok}`, () => {
    assert.equal(evaluationOutput.safeParse({ ...validEvaluation, ...overrides }).success, ok);
  });
}

test("evaluationOrder asks for the written feedback before the scores", () => {
  assert.deepEqual(evaluationOrder.numeric, ["scores_by_category", "overall_score"]);
  assert.equal(evaluationOrder.reasoning[0], "moments");
});
