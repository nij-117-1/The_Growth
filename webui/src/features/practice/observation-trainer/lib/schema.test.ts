// src/features/practice/observation-trainer/lib/schema.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { orderViolation } from "@/features/ai/lib/structured";
import { evaluatorOrder, evaluatorOutput, revealerOrder, revealerOutput } from "./schema";

const validEvaluation = {
  accuracy_assessment: "Most claims match the description.",
  scenario_relevance_assessment: "Noticed the cash box.",
  strengths: ["Named the stall"],
  areas_for_improvement: ["Check the background"],
  scenario_specific_feedback: "Look for exits and people.",
  feedback_message: "Good start.",
  observation_rating: "Intermediate",
  score_out_of_10: 6,
};

const validReveal = {
  missed_details: [
    { detail: "A bicycle by the gate", category: "background", significance: "Shows traffic.", scenario_priority: "low" },
  ],
  scenario_skill_gap: "Scanning the background.",
  training_tip: "Scan left to right.",
  practice_exercise: "Spend 30 seconds on the edges.",
  encouragement: "You are improving.",
  observation_score_if_these_noticed: 8,
};

describe("evaluator output schema", () => {
  it("accepts a complete evaluation (happy path)", () => {
    assert.equal(evaluatorOutput.safeParse(validEvaluation).success, true);
  });

  it("rejects ratings outside the four allowed levels", () => {
    assert.equal(evaluatorOutput.safeParse({ ...validEvaluation, observation_rating: "Master" }).success, false);
  });

  it("keeps the score a whole number from 1 to 10", () => {
    const cases: [number, boolean][] = [
      [0, false],
      [1, true],
      [10, true],
      [11, false],
      [6.5, false],
    ];
    for (const [score, ok] of cases) {
      assert.equal(evaluatorOutput.safeParse({ ...validEvaluation, score_out_of_10: score }).success, ok, `score ${score}`);
    }
  });

  it("caps strengths at 10 items", () => {
    const eleven = Array.from({ length: 11 }, (_, i) => `strength ${i}`);
    assert.equal(evaluatorOutput.safeParse({ ...validEvaluation, strengths: eleven }).success, false);
  });
});

describe("reveal output schema", () => {
  it("accepts a complete reveal (happy path)", () => {
    assert.equal(revealerOutput.safeParse(validReveal).success, true);
  });

  it("allows an empty list of missed details (empty state)", () => {
    assert.equal(revealerOutput.safeParse({ ...validReveal, missed_details: [] }).success, true);
  });

  it("rejects an unknown scenario priority", () => {
    const item = { ...validReveal.missed_details[0], scenario_priority: "urgent" };
    assert.equal(revealerOutput.safeParse({ ...validReveal, missed_details: [item] }).success, false);
  });

  it("caps the missed details at 20 items", () => {
    const many = Array.from({ length: 21 }, () => validReveal.missed_details[0]);
    assert.equal(revealerOutput.safeParse({ ...validReveal, missed_details: many }).success, false);
  });
});

describe("reasoning-before-number order rules", () => {
  // The rules must name exactly the keys the schema defines, so the order check cannot silently pass.
  it("evaluator rule names every schema key exactly once", () => {
    const names = [...evaluatorOrder.reasoning, ...evaluatorOrder.numeric].sort();
    assert.deepEqual(names, Object.keys(evaluatorOutput.shape).sort());
  });

  it("reveal rule names every schema key exactly once", () => {
    const names = [...revealerOrder.reasoning, ...revealerOrder.numeric].sort();
    assert.deepEqual(names, Object.keys(revealerOutput.shape).sort());
  });

  it("accepts the evaluator's real key order (reasoning, then rating and score)", () => {
    const keys = [...evaluatorOrder.reasoning, ...evaluatorOrder.numeric];
    const raw = JSON.stringify(Object.fromEntries(keys.map((key) => [key, key]))).replace(/"score_out_of_10":"score_out_of_10"/, '"score_out_of_10":6');
    assert.equal(orderViolation(raw, evaluatorOrder), null);
  });

  it("flags the evaluator when the rating is written before the feedback", () => {
    const keys = ["observation_rating", ...evaluatorOrder.reasoning, "score_out_of_10"];
    const raw = `{${keys.map((key) => `"${key}":${key === "score_out_of_10" ? 6 : JSON.stringify(key)}`).join(",")}}`;
    assert.match(orderViolation(raw, evaluatorOrder) ?? "", /appeared before reasoning/);
  });

  it("flags a numeric score written before its reasoning", () => {
    const raw = JSON.stringify({ score_out_of_10: 6, feedback_message: "ok" });
    assert.match(orderViolation(raw, { reasoning: ["feedback_message"], numeric: ["score_out_of_10"] }) ?? "", /appeared before reasoning/);
  });

  it("passes when reasoning comes before the score", () => {
    const raw = JSON.stringify({ feedback_message: "ok", score_out_of_10: 6 });
    assert.equal(orderViolation(raw, { reasoning: ["feedback_message"], numeric: ["score_out_of_10"] }), null);
  });
});
