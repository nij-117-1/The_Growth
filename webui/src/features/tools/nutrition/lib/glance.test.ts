// src/features/tools/nutrition/lib/glance.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { GLANCE_LIMIT, nutritionGlance } from "./glance";
import type { NutritionAnalysis } from "../types";

const base: NutritionAnalysis = {
  items_checked: ["1 banana"],
  nutrients: [
    { name: "Sodium", category: "mineral", amount: "900 mg", percent_daily_value: "39%", status: "high" },
    { name: "Iron", category: "mineral", amount: "1 mg", percent_daily_value: "6%", status: "low" },
  ],
  vitamin_highlights: [],
  likely_gaps: ["Iron", "Fibre"],
  cautions: [],
  summary: "Fine.",
  health_score: 4,
};

test("happy path: takes the score, the gaps and the nutrients flagged high", () => {
  assert.deepEqual(nutritionGlance(base), { score: 4, gaps: ["Iron", "Fibre"], limit: ["Sodium, 900 mg"] });
});

test("keeps only the first few gaps and limits", () => {
  const many: NutritionAnalysis = {
    ...base,
    likely_gaps: ["A", "B", "C", "D", "E"],
    nutrients: ["X", "Y", "Z", "W"].map((name) => ({
      name,
      category: "other" as const,
      amount: "1 g",
      percent_daily_value: "Not stated",
      status: "high" as const,
    })),
  };
  const glance = nutritionGlance(many);
  assert.equal(glance.gaps.length, GLANCE_LIMIT);
  assert.equal(glance.limit.length, GLANCE_LIMIT);
});

test("empty lists give empty glance lists, not errors", () => {
  assert.deepEqual(nutritionGlance({ ...base, likely_gaps: [], nutrients: [] }), { score: 4, gaps: [], limit: [] });
});

test("edge: whitespace and blank gaps are tidied and dropped", () => {
  const glance = nutritionGlance({ ...base, likely_gaps: ["  Iron\n  intake ", "   "] });
  assert.deepEqual(glance.gaps, ["Iron intake"]);
});
