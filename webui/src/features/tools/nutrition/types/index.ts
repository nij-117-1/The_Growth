// src/features/tools/nutrition/types/index.ts
/**
 * Zod schemas + TypeScript types for the Vitamin & Nutrition Checker.
 * The same schema validates the model's tool call and types the UI.
 */
import { z } from "zod";

export const NutrientSchema = z.object({
  name: z.string(),
  category: z.enum(["macronutrient", "vitamin", "mineral", "other"]),
  amount: z.string(),
  percent_daily_value: z.string(),
  status: z.enum(["low", "adequate", "high", "unknown"]),
});
export type Nutrient = z.infer<typeof NutrientSchema>;

export const NutritionAnalysisSchema = z.object({
  items_checked: z.array(z.string()),
  nutrients: z.array(NutrientSchema),
  vitamin_highlights: z.array(z.string()),
  likely_gaps: z.array(z.string()),
  cautions: z.array(z.string()),
  summary: z.string(),
  health_score: z.number().int().min(1).max(5),
});
/** Saved results from older versions lack the newer fields, so they are optional here. */
export type NutritionAnalysis = z.infer<typeof NutritionAnalysisSchema> & {
  basis?: "label" | "estimate" | "mixed";
  portion_assumed?: string;
  allergens?: string[];
};

export interface NutritionCheckPayload {
  file: File | null;
  food_text: string;
  quantity: string;
  goal: string;
}
