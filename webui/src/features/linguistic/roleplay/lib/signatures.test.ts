import { test } from "node:test";
import assert from "node:assert/strict";
import { ROLEPLAY_TURN_ORDER, roleplayScenarioSchema, roleplayTurnSchema } from "./signatures";

const validTurn = {
  linguistic_critique: "Good start.",
  corrected_message: "",
  correction_note: "",
  ai_character_response: "Bonjour !",
  response_reading: "",
  response_translation: "Hello!",
  suggested_strategies: [],
  fluency_score: 6,
  is_goal_achieved: false,
};

test("the order rule lists every turn field exactly once", () => {
  const ordered = [...ROLEPLAY_TURN_ORDER.reasoning, ...ROLEPLAY_TURN_ORDER.numeric].sort();
  assert.deepEqual(ordered, Object.keys(roleplayTurnSchema.shape).sort());
});

test("reasoning fields come before the score and the verdict", () => {
  assert.deepEqual(ROLEPLAY_TURN_ORDER.numeric, ["fluency_score", "is_goal_achieved"]);
  assert.equal(ROLEPLAY_TURN_ORDER.reasoning.at(-1), "suggested_strategies");
});

test("a complete turn is accepted", () => {
  assert.equal(roleplayTurnSchema.safeParse(validTurn).success, true);
});

test("invalid turns are rejected", () => {
  const cases: [string, unknown][] = [
    ["fluency below 1", { ...validTurn, fluency_score: 0 }],
    ["fluency above 10", { ...validTurn, fluency_score: 11 }],
    ["fractional fluency", { ...validTurn, fluency_score: 5.5 }],
    ["empty character reply", { ...validTurn, ai_character_response: "" }],
    ["too many strategies", { ...validTurn, suggested_strategies: ["a", "b", "c", "d"] }],
    ["goal flag as a string", { ...validTurn, is_goal_achieved: "yes" }],
  ];
  for (const [label, value] of cases) {
    assert.equal(roleplayTurnSchema.safeParse(value).success, false, label);
  }
});

test("scenario output needs a title and a persona prompt", () => {
  assert.equal(roleplayScenarioSchema.safeParse({ title: "Café", system_prompt: "You are a barista." }).success, true);
  assert.equal(roleplayScenarioSchema.safeParse({ title: "", system_prompt: "x" }).success, false);
  assert.equal(roleplayScenarioSchema.safeParse({ title: "Café", system_prompt: "" }).success, false);
  assert.equal(roleplayScenarioSchema.safeParse({ title: "x".repeat(121), system_prompt: "x" }).success, false);
});
