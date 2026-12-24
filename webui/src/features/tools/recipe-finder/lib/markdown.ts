// src/features/tools/recipe-finder/lib/markdown.ts
/**
 * Plain Markdown of a What Can I Cook? result, used by the Copy and Download
 * actions. Pure, so it can be tested in plain Node.
 */
import type { RecipeFinderResult } from "../types";

/** Drops a number or bullet the model put in front of a step, because the list numbers them. */
export function plainStep(step: string): string {
  return step.replace(/^\s*(?:(?:step\s*)?\d+[.):]|[-*•])\s+/i, "");
}

export function recipesToMarkdown(result: RecipeFinderResult): string {
  const lines: string[] = [];
  if (result.restrictions_used) {
    lines.push(
      `> Asked to respect: ${result.restrictions_used}. AI can miss hidden ingredients: check every label.`,
      "",
    );
  }
  lines.push("## What I can see", "");
  if (result.detected_items.length) {
    lines.push(...result.detected_items.map((item) => `- ${item}`));
  } else {
    lines.push("No food items were identified.");
  }
  lines.push("");
  if (result.pantry_summary) lines.push(result.pantry_summary, "");

  lines.push("## Summary", "", result.summary, "");

  result.recipes.forEach((recipe, index) => {
    lines.push(`## ${index + 1}. ${recipe.name}`, "", `${recipe.total_time} · ${recipe.difficulty}`, "");
    if (recipe.why_it_fits) lines.push(recipe.why_it_fits, "");
    lines.push(`**From your items:** ${recipe.uses_from_your_items.join(", ") || "None listed."}`, "");
    lines.push(`**To buy:** ${recipe.missing_items.join(", ") || "Nothing extra needed."}`, "");
    lines.push("**Steps**", "");
    recipe.steps.forEach((step, stepIndex) => lines.push(`${stepIndex + 1}. ${plainStep(step)}`));
    lines.push("");
    if (recipe.tips) lines.push(`**Tips:** ${recipe.tips}`, "");
  });

  lines.push("AI-generated. Check ingredients, times, and steps before you rely on them.", "");
  return lines.join("\n");
}
