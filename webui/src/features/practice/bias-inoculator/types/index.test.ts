// src/features/practice/bias-inoculator/types/index.test.ts
/**
 * Tests for the Bias Inoculator form and request rules. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/practice/bias-inoculator/types/index.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { BiasFormSchema, BiasRequestSchema, targetBiases } from "./index";
import { targetBiasOptions } from "../lib/options";

test("form: trims the field of interest and keeps the chosen bias (happy path)", () => {
  const parsed = BiasFormSchema.parse({ user_interest: "  Trading  ", target_bias: "anchoring" });
  assert.equal(parsed.user_interest, "Trading");
  assert.equal(parsed.target_bias, "anchoring");
});

test("form: target_bias defaults to random when omitted", () => {
  const parsed = BiasFormSchema.parse({ user_interest: "Engineering" });
  assert.equal(parsed.target_bias, "random");
});

test("form: empty field of interest is rejected (empty and error path)", () => {
  const result = BiasFormSchema.safeParse({ user_interest: "   ", target_bias: "random" });
  assert.equal(result.success, false);
  if (!result.success) {
    assert.equal(result.error.issues[0]?.message, "Field of interest is required");
  }
});

test("form: field of interest longer than 200 characters is rejected", () => {
  const result = BiasFormSchema.safeParse({ user_interest: "x".repeat(201), target_bias: "random" });
  assert.equal(result.success, false);
});

test("request: an unknown bias is rejected, so a tampered client value cannot reach the model", () => {
  const result = BiasRequestSchema.safeParse({ user_interest: "Dating", target_bias: "made_up" });
  assert.equal(result.success, false);
});

test("request: a known bias is accepted without a target_bias for random", () => {
  assert.equal(BiasRequestSchema.safeParse({ user_interest: "Dating" }).success, true);
  assert.equal(BiasRequestSchema.safeParse({ user_interest: "Dating", target_bias: "sunk_cost" }).success, true);
});

test("options: every form choice except random is a real target bias", () => {
  const values = targetBiasOptions.map((option) => option.value);
  assert.equal(values[0], "random");
  assert.deepEqual(values.slice(1).sort(), [...targetBiases].sort());
});
