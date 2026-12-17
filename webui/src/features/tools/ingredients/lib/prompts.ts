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
ingredients that appear in neither source.`;

export const ingredientsSchema = z.object({
  extracted_ingredients: z.array(z.string()).describe("List of detected ingredients."),
  risk_factors: z
    .array(z.string())
    .describe("List of concerning additives, allergens, or high-sugar items."),
  summary_analysis: z
    .string()
    .describe("A brief explanation of why this level was assigned."),
  health_level: HealthLevelSchema.describe("The assigned health level (1-5)."),
});

export const ingredientsOrder: OrderRule = {
  reasoning: ["extracted_ingredients", "risk_factors", "summary_analysis"],
  numeric: ["health_level"],
};
