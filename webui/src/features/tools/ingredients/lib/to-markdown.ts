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
    `## Health level ${result.health_level} / 5`,
    "",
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
