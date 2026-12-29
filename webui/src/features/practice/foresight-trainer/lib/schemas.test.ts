// src/features/practice/foresight-trainer/lib/schemas.test.ts
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DECISION_ORDER_RULE, REVIEW_ORDER_RULE, decisionOutputSchema, reviewOutputSchema } from "./schemas";

/** Every key of a schema must be named once in the order rule, so no field is left out of the order check. */
function assertRuleCoversSchema(rule: { reasoning: readonly string[]; numeric: readonly string[] }, keys: string[]) {
  const named = [...rule.reasoning, ...rule.numeric];
  assert.deepEqual([...named].sort(), [...keys].sort());
  assert.equal(new Set(named).size, named.length, "a key is listed twice");
}

describe("order rules", () => {
  it("review: names every field once, with the scores last (happy path)", () => {
    assertRuleCoversSchema(REVIEW_ORDER_RULE, Object.keys(reviewOutputSchema.shape));
    assert.deepEqual(REVIEW_ORDER_RULE.numeric, ["scores"]);
    assert.equal(REVIEW_ORDER_RULE.reasoning.at(-1), "coaching_question");
  });

  it("decision: names every field once, with the scores last", () => {
    assertRuleCoversSchema(DECISION_ORDER_RULE, Object.keys(decisionOutputSchema.shape));
    assert.deepEqual(DECISION_ORDER_RULE.numeric, ["scores"]);
  });

  it("decision: the consequences and next scene are written before the scores (boundary)", () => {
    const reasoning = [...DECISION_ORDER_RULE.reasoning];
    const scoresAt = [...reasoning, ...DECISION_ORDER_RULE.numeric].indexOf("scores");
    for (const key of ["hidden_reveal", "next_scene", "custom_option_prompt"]) {
      assert.ok(reasoning.indexOf(key) < scoresAt, `${key} must come before scores`);
    }
  });
});

describe("output schemas (invalid input)", () => {
  const validScores = { foresight: 7, empathy: 6, creativity: 5, risk_awareness: 8, reasoning_quality: 9 };
  const coach = {
    strengths: [],
    blind_spots: [],
    thinking_pattern: "",
    one_lesson: "",
    bias_alert: "",
    growth_edge: "",
    coaching_question: "",
  };

  it("accepts a review with scores in range", () => {
    assert.equal(reviewOutputSchema.safeParse({ ...coach, scores: validScores }).success, true);
  });

  it("rejects a score outside 0 to 10 (error path)", () => {
    for (const bad of [-1, 11, 7.5]) {
      const result = reviewOutputSchema.safeParse({ ...coach, scores: { ...validScores, empathy: bad } });
      assert.equal(result.success, false, `score ${bad} should be rejected`);
    }
  });

  it("rejects a review that is missing its scores (empty state)", () => {
    assert.equal(reviewOutputSchema.safeParse(coach).success, false);
  });
});
