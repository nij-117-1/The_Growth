// src/features/tools/nutrition/lib/to-markdown.ts
/**
 * Turns a nutrition analysis into Markdown for the shared Copy and Download actions.
 * Pure, so it can be tested in plain Node.
 */
import type { NutritionAnalysis } from "../types";

/** Keeps one table cell on one line and escapes pipes. */
function cell(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
}

function bullets(items: string[], empty: string): string[] {
  return items.length ? items.map((item) => `- ${item.replace(/\s+/g, " ").trim()}`) : [empty];
}

export function nutritionToMarkdown(result: NutritionAnalysis): string {
  const nutrientRows = result.nutrients.map(
    (n) => `| ${cell(n.name)} | ${n.category} | ${cell(n.amount)} | ${cell(n.percent_daily_value)} | ${n.status} |`,
  );
  const nutrients = result.nutrients.length
    ? ["| Nutrient | Category | Amount | % Daily Value | Status |", "| --- | --- | --- | --- | --- |", ...nutrientRows]
    : ["No nutrient values could be estimated."];

  return [
    "# Vitamin & Nutrition Check",
    "",
    "AI-generated estimate. For general information only, not medical advice.",
    "",
    `Health score: ${result.health_score} / 5`,
    "",
    ...(result.portion_assumed ? [`Amounts are for: ${result.portion_assumed}`, ""] : []),
    ...(result.allergens
      ? [
          "## Allergens",
          ...bullets(result.allergens, "None spotted. This is not a guarantee: check the packaging."),
          "",
        ]
      : []),
    "## Foods checked",
    ...bullets(result.items_checked, "No foods were identified."),
    "",
    "## Nutrients",
    ...nutrients,
    "",
    "## Vitamin highlights",
    ...bullets(result.vitamin_highlights, "No standout vitamins or minerals."),
    "",
    "## Likely gaps",
    ...bullets(result.likely_gaps, "No obvious gaps for this goal."),
    "",
    "## Cautions",
    ...bullets(result.cautions, "None listed."),
    "",
    "## Summary",
    result.summary.trim(),
    "",
  ].join("\n");
}
