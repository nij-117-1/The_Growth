// src/features/tools/ingredients/lib/to-markdown.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { ingredientsResultToMarkdown } from "./to-markdown";
import type { IngredientAnalysisResponse } from "../types";

const result: IngredientAnalysisResponse = {
  extracted_ingredients: ["wheat flour", "sugar", "palm oil"],
  health_level: 2,
  risk_factors: ["High in added sugar"],
  summary_analysis: "A sweet biscuit.",
  checked_for: "palm oil",
  avoid_matches: ["palm oil"],
  file_path: "",
  status: "success",
};

test("happy path: labels the result as an AI-generated estimate and shows the level", () => {
  const md = ingredientsResultToMarkdown(result);
  assert.match(md, /_AI-generated estimate, not medical advice\._/);
  assert.match(md, /## Health level 2 \/ 5/);
  assert.match(md, /## Things to avoid: palm oil/);
  assert.match(md, /^- palm oil$/m);
});

test("empty state: a list with no readable ingredients gives no score", () => {
  const md = ingredientsResultToMarkdown({ ...result, extracted_ingredients: [], avoid_matches: [] });
  assert.match(md, /No ingredients could be read, so there is no score\./);
  assert.doesNotMatch(md, /Health level/);
  assert.match(md, /No match spotted\. This is not a guarantee: read the label\./);
});

test("allergens: lists each allergen, or says none were spotted", () => {
  const withAllergens = ingredientsResultToMarkdown({ ...result, allergens: ["peanuts", "milk"] });
  assert.match(withAllergens, /## Allergens\n\n- peanuts\n- milk/);

  const none = ingredientsResultToMarkdown({ ...result, allergens: [] });
  assert.match(none, /## Allergens\n\nNone spotted\. This is not a guarantee: read the label\./);
});

test("older results without an allergens field omit the Allergens section", () => {
  const md = ingredientsResultToMarkdown({ ...result, allergens: undefined });
  assert.doesNotMatch(md, /## Allergens/);
});

test("uncertainty: shown under 'Not certain' only when present", () => {
  const md = ingredientsResultToMarkdown({ ...result, uncertainty: "The fine print was blurred." });
  assert.match(md, /## Not certain\n\nThe fine print was blurred\./);
  assert.doesNotMatch(ingredientsResultToMarkdown({ ...result, uncertainty: undefined }), /Not certain/);
});

test("no 'things to avoid' request: the section is left out", () => {
  const md = ingredientsResultToMarkdown({ ...result, checked_for: undefined, avoid_matches: undefined });
  assert.doesNotMatch(md, /Things to avoid/);
  assert.doesNotMatch(md, /No match spotted/);
});

test("risk factors: listed only when there are some", () => {
  assert.match(ingredientsResultToMarkdown(result), /## Risk factors\n\n- High in added sugar/);
  assert.doesNotMatch(ingredientsResultToMarkdown({ ...result, risk_factors: [] }), /Risk factors/);
});
