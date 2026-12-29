// src/features/tools/nutrition/lib/prompts.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { orderViolation } from "@/features/ai/lib/structured";
import { nutritionOrder, nutritionSchema } from "./prompts";

const validOutput = {
  items_checked: ["1 banana"],
  nutrients: [
    { name: "Potassium", category: "mineral", amount: "420 mg", percent_daily_value: "9%", status: "adequate" },
  ],
  vitamin_highlights: ["Potassium"],
  likely_gaps: [],
  cautions: [],
  summary: "A small snack.",
  basis: "estimate",
  portion_assumed: "1 medium banana",
  allergens: [],
  health_score: 4,
};

test("order rule: reasoning fields before health_score is accepted", () => {
  const raw = JSON.stringify(validOutput);
  assert.equal(orderViolation(raw, nutritionOrder), null);
});

test("order rule: health_score written before its reasoning is rejected", () => {
  const { health_score, ...rest } = validOutput;
  const raw = JSON.stringify({ health_score, ...rest });
  assert.match(orderViolation(raw, nutritionOrder) ?? "", /appeared before reasoning/);
});

test("order rule: a missing field is reported by name", () => {
  const { summary, ...rest } = validOutput;
  const message = orderViolation(JSON.stringify(rest), nutritionOrder);
  assert.match(message ?? "", /missing fields: .*summary/);
});

test("schema: accepts a complete valid output", () => {
  assert.equal(nutritionSchema.safeParse(validOutput).success, true);
});

test("schema: health_score must be a whole number from 1 to 5", () => {
  for (const score of [0, 6, 3.5, -1]) {
    const result = nutritionSchema.safeParse({ ...validOutput, health_score: score });
    assert.equal(result.success, false, `score ${score} should be rejected`);
  }
  for (const score of [1, 5]) {
    assert.equal(nutritionSchema.safeParse({ ...validOutput, health_score: score }).success, true);
  }
});

test("schema: basis, nutrient category and status must be known values", () => {
  assert.equal(nutritionSchema.safeParse({ ...validOutput, basis: "guess" }).success, false);
  const badNutrient = { ...validOutput.nutrients[0], category: "herb" };
  assert.equal(nutritionSchema.safeParse({ ...validOutput, nutrients: [badNutrient] }).success, false);
  const badStatus = { ...validOutput.nutrients[0], status: "great" };
  assert.equal(nutritionSchema.safeParse({ ...validOutput, nutrients: [badStatus] }).success, false);
});

test("schema: allergens is required, so an empty list must be sent explicitly", () => {
  const { allergens, ...withoutAllergens } = validOutput;
  assert.equal(nutritionSchema.safeParse(withoutAllergens).success, false);
  assert.equal(nutritionSchema.safeParse({ ...validOutput, allergens: [] }).success, true);
});
