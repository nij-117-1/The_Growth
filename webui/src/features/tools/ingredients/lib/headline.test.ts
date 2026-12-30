// src/features/tools/ingredients/lib/headline.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { resultHeadline } from "./headline";
import type { IngredientAnalysisResponse } from "../types";

const base: IngredientAnalysisResponse = {
  extracted_ingredients: ["water", "sugar"],
  health_level: 4,
  risk_factors: [],
  summary_analysis: "Simple list.",
  allergens: [],
  avoid_matches: [],
  uncertainty: "",
  file_path: "",
  status: "success",
};

test("nothing readable gives the unknown tone and no score wording", () => {
  const h = resultHeadline({ ...base, extracted_ingredients: [] });
  assert.equal(h.tone, "unknown");
  assert.match(h.text, /no answer yet/);
});

test("an avoid match wins over everything else and counts the matches", () => {
  const one = resultHeadline({ ...base, health_level: 5, allergens: ["milk"], avoid_matches: ["milk powder"] });
  assert.equal(one.tone, "avoid");
  assert.equal(one.text, "Contains 1 thing you avoid.");
  const two = resultHeadline({ ...base, avoid_matches: ["a", "b"] });
  assert.equal(two.text, "Contains 2 things you avoid.");
});

test("allergens without an avoid match give a caution with a plural count", () => {
  const h = resultHeadline({ ...base, allergens: ["milk", "soy"] });
  assert.equal(h.tone, "caution");
  assert.equal(h.text, "Lists 2 allergens. Read the label before you eat it.");
  assert.equal(resultHeadline({ ...base, allergens: ["egg"] }).text, "Lists 1 allergen. Read the label before you eat it.");
});

test("low health levels are a caution that points to the reasons", () => {
  assert.equal(resultHeadline({ ...base, health_level: 1 }).tone, "caution");
  assert.equal(resultHeadline({ ...base, health_level: 2 }).text, "Lower health level (2 / 5): see the reasons below.");
});

test("middle and high levels are neutral and never say the product is safe", () => {
  const mid = resultHeadline({ ...base, health_level: 3 });
  assert.equal(mid.tone, "neutral");
  const high = resultHeadline({ ...base, health_level: 5 });
  assert.equal(high.tone, "neutral");
  assert.equal(high.text, "Few concerns found on this label.");
  for (const h of [mid, high]) assert.doesNotMatch(h.text, /safe/i);
});

test("older results without the optional fields still work", () => {
  const { allergens: _a, avoid_matches: _m, ...legacy } = base;
  void _a;
  void _m;
  assert.equal(resultHeadline(legacy as IngredientAnalysisResponse).tone, "neutral");
});
