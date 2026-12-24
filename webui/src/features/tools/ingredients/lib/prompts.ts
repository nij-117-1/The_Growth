// src/features/tools/ingredients/lib/prompts.ts
/**
 * Instructions, output schema, and order rule for the Ingredients Checker.
 * Ported from Backend/tools/ingredients/services.py (IngredientsChecker signature).
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";
import { HealthLevelSchema } from "../types";

export const ingredientsInstructions = `You are an expert nutritionist and food safety analyst. Analyze the provided
ingredients (from the attached photo of the ingredients list on the packaging, if one
is attached, and from the "Manual text input" section if given) and categorize the product on
a Health Level scale from 1 to 5.

Level Scale:
1: Ultra-processed / Harmful additives (Avoid)
2: High Sugar/Sodium or Artificial Preservatives
3: Moderately processed but generally safe
4: Whole foods with minimal processing
5: Organic / Pure / Highly Nutritious (Excellent)

Use the manual text as a correction when the photo is blurry, or as the only source when no photo is attached. Do not invent
ingredients that appear in neither source.

Allergens and safety:
- allergens: every common allergen named or clearly implied by a listed ingredient (for example
  "whey (milk)"), plus any "contains" or "may contain" statement you can read.
- avoid_matches: only for the "Things to avoid" section. List each ingredient or statement that
  matches, with a few words saying why. Include likely hidden sources. Empty if nothing matches
  or nothing was given. Never state that the product is safe.
- uncertainty: say what was blurry, cut off, ambiguous (for example "natural flavours"), or
  missing. Use an empty string if nothing was unclear.
- If you cannot read any ingredients, return an empty list and say so in uncertainty.`;

export const ingredientsSchema = z.object({
  extracted_ingredients: z.array(z.string()).describe("List of detected ingredients."),
  risk_factors: z
    .array(z.string())
    .describe("List of concerning additives, allergens, or high-sugar items."),
  allergens: z.array(z.string()).describe("Common allergens present or possibly present."),
  avoid_matches: z.array(z.string()).describe("Matches for the user's things to avoid."),
  uncertainty: z.string().describe("What could not be read or judged, or an empty string."),
  summary_analysis: z
    .string()
    .describe("A brief explanation of why this level was assigned."),
  health_level: HealthLevelSchema.describe("The assigned health level (1-5)."),
});

export const ingredientsOrder: OrderRule = {
  reasoning: ["extracted_ingredients", "risk_factors", "allergens", "avoid_matches", "uncertainty", "summary_analysis"],
  numeric: ["health_level"],
};
