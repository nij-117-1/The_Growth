// src/features/practice/bias-inoculator/actions/generate.test.ts
/**
 * Tests for the Bias Inoculator server action's input checks. Only the rejection paths run here:
 * they fail before any model client is created, so no network or AI call is made.
 * Run from webui/ with: node /tmp/opencode/run-test.cjs src/features/practice/bias-inoculator/actions/generate.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { generateBiasScenarioAction } from "./generate";

test("action: an empty field of interest is rejected before any model call (empty state)", async () => {
  const result = await generateBiasScenarioAction({ user_interest: "   ", target_bias: "random" });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.error, "Invalid bias scenario request: Field of interest is required");
  }
});

test("action: a field of interest over 200 characters is rejected (boundary)", async () => {
  const result = await generateBiasScenarioAction({ user_interest: "x".repeat(201), target_bias: "random" });
  assert.equal(result.ok, false);
});

test("action: a field of interest of exactly 200 characters passes the form check (boundary)", async () => {
  // Passes validation, then fails only because no user is signed in or no model is configured.
  // The error must not be the validation message.
  const result = await generateBiasScenarioAction({ user_interest: "x".repeat(200), target_bias: "random" });
  if (!result.ok) {
    assert.doesNotMatch(result.error, /Invalid bias/);
  }
});

test("action: a bias outside the known list is rejected, so a tampered value never reaches the model", async () => {
  const result = await generateBiasScenarioAction({ user_interest: "Dating", target_bias: "made_up" });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.error, /^Invalid bias payload:/);
  }
});
