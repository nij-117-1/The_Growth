// src/features/tools/nutrition/lib/glance.ts
/**
 * The short answer shown above a nutrition check: the score, the first gaps for the goal,
 * and the nutrients flagged as too high. Pure, so it can be tested in plain Node.
 */
import type { NutritionAnalysis } from "../types";

export const GLANCE_LIMIT = 3;

export interface NutritionGlance {
  score: number;
  gaps: string[];
  /** Nutrients flagged "high", as "Name, amount". */
  limit: string[];
}

function clean(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function nutritionGlance(result: NutritionAnalysis): NutritionGlance {
  const gaps = result.likely_gaps.map(clean).filter(Boolean).slice(0, GLANCE_LIMIT);
  const limit = result.nutrients
    .filter((nutrient) => nutrient.status === "high")
    .map((nutrient) => clean(`${nutrient.name}, ${nutrient.amount}`))
    .slice(0, GLANCE_LIMIT);
  return { score: result.health_score, gaps, limit };
}
