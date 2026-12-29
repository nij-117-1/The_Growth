import { test } from "node:test";
import assert from "node:assert/strict";
import { generateScenarioAction } from "./index";
import { RANDOM_CHOICE, type ScenarioFormValues } from "../types";

// Only inputs that fail validation are used here. Those return before any model call,
// so no network, key or model is needed.
const valid: ScenarioFormValues = {
  difficulty: RANDOM_CHOICE,
  category: RANDOM_CHOICE,
  audience: RANDOM_CHOICE,
  channel: RANDOM_CHOICE,
  tone: RANDOM_CHOICE,
  stakes: RANDOM_CHOICE,
  time_limit: RANDOM_CHOICE,
  user_context: "",
  real_situation: "",
};

test("invalid input: an over-long real situation is refused with a readable message", async () => {
  const result = await generateScenarioAction({ ...valid, real_situation: "a".repeat(1001) });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /^Invalid scenario request: /);
  assert.match(result.error, /1000 characters/);
});

test("invalid input: an over-long custom category is refused", async () => {
  const result = await generateScenarioAction({ ...valid, category: "c".repeat(101) });
  assert.equal(result.ok, false);
});

test("invalid input: an unknown difficulty is refused at the payload check", async () => {
  const result = await generateScenarioAction({ ...valid, difficulty: "extreme" });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /^Invalid scenario payload: /);
});

test("invalid input: a non-numeric time limit is refused at the payload check", async () => {
  const result = await generateScenarioAction({ ...valid, time_limit: "soon" });
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.match(result.error, /^Invalid scenario payload: /);
});
