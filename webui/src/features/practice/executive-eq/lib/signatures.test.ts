import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { orderViolation } from "@/features/ai/lib/structured";
import { EVALUATE_ORDER_RULE, evaluateOutputSchema, scenarioOutputSchema, turnOutputSchema } from "./signatures";

const review = {
  subtext_accuracy: "Partly.",
  strengths: ["Clear"],
  critical_flaws: ["Too long"],
  the_rewritten_pro_move: "Say it short.",
  coaching_tip: "Pause.",
  status_impact: "Maintained",
  strategic_grade: "C",
};

describe("evaluateOutputSchema", () => {
  test("happy path: a list given as an array is accepted", () => {
    assert.equal(evaluateOutputSchema.safeParse(review).success, true);
  });

  test("a list given as one string is accepted (the action splits it later)", () => {
    const parsed = evaluateOutputSchema.parse({ ...review, strengths: "- Clear\n- Calm" });
    assert.equal(parsed.strengths, "- Clear\n- Calm");
  });

  test("a non-list, non-string value is rejected", () => {
    assert.equal(evaluateOutputSchema.safeParse({ ...review, critical_flaws: 3 }).success, false);
  });

  test("missing reasoning field is rejected", () => {
    const { coaching_tip, ...rest } = review;
    assert.equal(evaluateOutputSchema.safeParse(rest).success, false);
  });
});

describe("EVALUATE_ORDER_RULE", () => {
  const schemaKeys = Object.keys(evaluateOutputSchema.shape);

  test("names every key of the evaluation schema exactly once", () => {
    const named = [...EVALUATE_ORDER_RULE.reasoning, ...EVALUATE_ORDER_RULE.numeric].sort();
    assert.deepEqual(named, [...schemaKeys].sort());
  });

  test("the numeric verdicts are the status and the grade", () => {
    assert.deepEqual([...EVALUATE_ORDER_RULE.numeric], ["status_impact", "strategic_grade"]);
  });
});

describe("orderViolation on an evaluation reply", () => {
  const rule = EVALUATE_ORDER_RULE;
  const ordered = JSON.stringify(review);

  test("happy path: reasoning first, then verdicts, is accepted", () => {
    assert.equal(orderViolation(ordered, rule), null);
  });

  test("a grade written before the reasoning is flagged", () => {
    const { strategic_grade, status_impact, ...restOfReview } = review;
    const badOrder = JSON.stringify({ strategic_grade, status_impact, ...restOfReview });
    assert.match(orderViolation(badOrder, rule) ?? "", /appeared before reasoning/);
  });

  test("a missing field is reported by name", () => {
    const { coaching_tip, ...rest } = review;
    assert.equal(orderViolation(JSON.stringify(rest), rule), "missing fields: coaching_tip");
  });
});

describe("scenario and turn output schemas", () => {
  test("scenario reply needs the NPC profile as text values", () => {
    const scenario = {
      scenario_title: "Board Review",
      setting_description: "A quiet room.",
      npc_profile: { name: "Ada Example", title: "CFO" },
      initial_stakes: "The budget.",
      opening_hook: "Shall we begin?",
      user_role: "VP of Sales",
      narrative_arc: "Get budget approved",
      learning_focus: "assertive_silence",
      difficulty_level: "Seasoned Exec",
    };
    assert.equal(scenarioOutputSchema.safeParse(scenario).success, true);
    assert.equal(scenarioOutputSchema.safeParse({ ...scenario, npc_profile: { age: 40 } }).success, false);
  });

  test("turn reply needs both the dialogue and the scene", () => {
    assert.equal(turnOutputSchema.safeParse({ npc_dialogue: "Well?", meeting_scenario: "Tense." }).success, true);
    assert.equal(turnOutputSchema.safeParse({ npc_dialogue: "Well?" }).success, false);
  });
});
