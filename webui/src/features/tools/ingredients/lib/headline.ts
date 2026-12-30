// src/features/tools/ingredients/lib/headline.ts
/**
 * Pure helper: the one-line answer shown above the full Ingredients Checker result.
 * It is worked out from the saved result only, so a reload shows the same line.
 */
import type { IngredientAnalysisResponse } from "../types";

export type HeadlineTone = "avoid" | "caution" | "neutral" | "unknown";

export interface ResultHeadline {
  tone: HeadlineTone;
  text: string;
}

function count(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function resultHeadline(result: IngredientAnalysisResponse): ResultHeadline {
  if (result.extracted_ingredients.length === 0) {
    return { tone: "unknown", text: "Could not read the ingredients, so there is no answer yet." };
  }
  const matches = result.avoid_matches ?? [];
  if (matches.length > 0) {
    return { tone: "avoid", text: `Contains ${count(matches.length, "thing", "things")} you avoid.` };
  }
  const allergens = result.allergens ?? [];
  if (allergens.length > 0) {
    return {
      tone: "caution",
      text: `Lists ${count(allergens.length, "allergen", "allergens")}. Read the label before you eat it.`,
    };
  }
  if (result.health_level <= 2) {
    return {
      tone: "caution",
      text: `Lower health level (${result.health_level} / 5): see the reasons below.`,
    };
  }
  if (result.health_level === 3) {
    return { tone: "neutral", text: "Moderately processed. See the reasons below." };
  }
  return { tone: "neutral", text: "Few concerns found on this label." };
}
