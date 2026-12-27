// src/features/tools/nutrition/lib/to-markdown.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { nutritionToMarkdown } from "./to-markdown";
import type { NutritionAnalysis } from "../types";

const analysis: NutritionAnalysis = {
  items_checked: ["1 banana", "200 ml milk"],
  nutrients: [
    { name: "Potassium", category: "mineral", amount: "420 mg", percent_daily_value: "9%", status: "adequate" },
    { name: "Fibre | soluble", category: "macronutrient", amount: "2 g", percent_daily_value: "7%", status: "low" },
  ],
  vitamin_highlights: ["Potassium"],
  likely_gaps: [],
  cautions: [],
  summary: "A light breakfast.",
  health_score: 3,
};

test("happy path: labels the output as an AI-generated estimate and keeps the table", () => {
  const md = nutritionToMarkdown(analysis);
  assert.match(md, /AI-generated estimate\. For general information only, not medical advice\./);
  assert.match(md, /\| Potassium \| mineral \| 420 mg \| 9% \| adequate \|/);
  assert.match(md, /Health score: 3 \/ 5/);
});

test("table cells escape pipes so one nutrient stays on one row", () => {
  const md = nutritionToMarkdown(analysis);
  assert.match(md, /\| Fibre \\\| soluble \| macronutrient \|/);
});

test("empty state: no nutrients and no gaps each show a plain message", () => {
  const md = nutritionToMarkdown({ ...analysis, nutrients: [], items_checked: [] });
  assert.match(md, /No nutrient values could be estimated\./);
  assert.match(md, /No foods were identified\./);
  assert.match(md, /No obvious gaps for this goal\./);
});
