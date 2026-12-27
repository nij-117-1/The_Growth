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
