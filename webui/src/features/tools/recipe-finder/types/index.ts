// src/features/tools/recipe-finder/types/index.ts
/**
 * Zod schemas + TypeScript types for the What Can I Cook? recipe finder.
 */
import { z } from "zod";

export const RecipeSchema = z.object({
  name: z.string(),
  why_it_fits: z.string(),
  uses_from_your_items: z.array(z.string()),
  missing_items: z.array(z.string()),
  steps: z.array(z.string()),
  total_time: z.string(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  tips: z.string(),
});
export type Recipe = z.infer<typeof RecipeSchema>;

export const RecipeFinderResultSchema = z.object({
  detected_items: z.array(z.string()),
  pantry_summary: z.string(),
  recipes: z.array(RecipeSchema),
  summary: z.string(),
});
/** restrictions_used is what the user asked for. Results saved by older versions lack it. */
export type RecipeFinderResult = z.infer<typeof RecipeFinderResultSchema> & { restrictions_used?: string };

export interface RecipeFinderPayload {
  file: File | null;
  items_text: string;
  meal: string;
  max_time: string;
  skill: string;
  servings: string;
  diet: string;
  cuisine: string;
}
