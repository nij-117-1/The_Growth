// src/features/tools/ingredients/lib/to-markdown.ts
/**
 * Pure helper: turns an Ingredients Checker result into Markdown for the
 * copy and download actions in ResultActions.
 */
import type { IngredientAnalysisResponse } from "../types";

export function ingredientsResultToMarkdown(result: IngredientAnalysisResponse): string {
  const lines: string[] = [
    "# Ingredients Checker",
    "",
    "_AI-generated estimate, not medical advice._",
    "",
    result.extracted_ingredients.length
      ? `## Health level ${result.health_level} / 5`
      : "No ingredients could be read, so there is no score.",
    "",
    ...(result.checked_for
      ? [
          `## Things to avoid: ${result.checked_for}`,
          "",
          ...(result.avoid_matches?.length
            ? result.avoid_matches.map((match) => `- ${match}`)
            : ["No match spotted. This is not a guarantee: read the label."]),
          "",
        ]
      : []),
    ...(result.allergens
      ? [
          "## Allergens",
          "",
          ...(result.allergens.length
            ? result.allergens.map((allergen) => `- ${allergen}`)
            : ["None spotted. This is not a guarantee: read the label."]),
          "",
        ]
      : []),
    ...(result.uncertainty ? ["## Not certain", "", result.uncertainty, ""] : []),
    "## Detected ingredients",
    "",
  ];
  if (result.extracted_ingredients.length) {
    lines.push(...result.extracted_ingredients.map((item) => `- ${item}`));
  } else {
    lines.push("No ingredients detected.");
  }
  if (result.risk_factors.length) {
    lines.push("", "## Risk factors", "", ...result.risk_factors.map((risk) => `- ${risk}`));
  }
  lines.push("", "## Analysis", "", result.summary_analysis, "");
  return lines.join("\n");
}
