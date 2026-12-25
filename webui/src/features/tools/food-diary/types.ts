// src/features/tools/food-diary/types.ts
/**
 * Zod schemas and types for the Food diary. The estimate schema is what the model must return
 * (through one forced tool call). The entry schemas validate what the browser sends to be saved.
 */
import { z } from "zod";

export const BASIS_VALUES = ["label", "estimate", "mixed"] as const;
export const CONFIDENCE_VALUES = ["low", "medium", "high"] as const;

export const MicronutrientSchema = z.object({
  name: z.string().trim().min(1).max(60),
  amount: z.number().min(0).max(100_000),
  unit: z.string().trim().max(12),
  /** Percent of the daily value. Null when there is no reference value. */
  percent_dv: z.number().min(0).max(2_000).nullable(),
});
export type Micronutrient = z.infer<typeof MicronutrientSchema>;

/** The numbers and notes for one meal or one supplement. Shared by the AI output and the saved record. */
const NUMBERS = {
  calories_kcal: z.number().min(0).max(5_000),
  protein_g: z.number().min(0).max(500),
  carbs_g: z.number().min(0).max(800),
  fat_g: z.number().min(0).max(400),
  fibre_g: z.number().min(0).max(200),
  sodium_mg: z.number().min(0).max(20_000),
};

export const MealEstimateSchema = z.object({
  description: z.string().trim().min(1).max(300),
  basis: z.enum(BASIS_VALUES),
  portion_assumed: z.string().trim().max(200),
  confidence: z.enum(CONFIDENCE_VALUES),
  notes: z.array(z.string().trim().max(200)).max(8),
  micronutrients: z.array(MicronutrientSchema).max(30),
  ...NUMBERS,
});
export type MealEstimate = z.infer<typeof MealEstimateSchema>;

/** What the model returns for a supplement label. One daily dose, no calories. */
export const SupplementEstimateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  basis: z.enum(BASIS_VALUES),
  portion_assumed: z.string().trim().max(200),
  notes: z.array(z.string().trim().max(200)).max(8),
  micronutrients: z.array(MicronutrientSchema).max(30),
});
export type SupplementEstimate = z.infer<typeof SupplementEstimateSchema>;

export const MEAL_SOURCES = ["photo", "text", "label", "manual"] as const;

/** A saved meal. Times are device-local "HH:MM" and the day is a "YYYY-MM-DD" calendar day. */
export const MealEntrySchema = z.object({
  id: z.string().min(1).max(64),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  name: z.string().trim().min(1).max(120),
  source: z.enum(MEAL_SOURCES),
  basis: z.enum(BASIS_VALUES),
  portion_assumed: z.string().trim().max(200),
  confidence: z.enum(CONFIDENCE_VALUES),
  notes: z.array(z.string().trim().max(200)).max(8),
  micronutrients: z.array(MicronutrientSchema).max(30),
  /** True when the user changed a number after the model estimated it. */
  edited: z.boolean(),
  createdAt: z.string(),
  ...NUMBERS,
});
export type MealEntry = z.infer<typeof MealEntrySchema>;

/** A supplement on the shelf. It counts toward every day, so it has no day or calories of its own. */
export const SupplementEntrySchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(120),
  basis: z.enum(BASIS_VALUES),
  portion_assumed: z.string().trim().max(200),
  notes: z.array(z.string().trim().max(200)).max(8),
  micronutrients: z.array(MicronutrientSchema).max(30),
  createdAt: z.string(),
});
export type SupplementEntry = z.infer<typeof SupplementEntrySchema>;

export const DiaryDataSchema = z.object({
  version: z.literal(1),
  /** ISO time the user agreed to the notice. Null until they do. */
  consentAt: z.string().nullable(),
  /** Optional daily calorie target set by hand. */
  calorieTarget: z.number().int().min(500).max(10_000).nullable(),
  meals: z.array(MealEntrySchema),
  supplements: z.array(SupplementEntrySchema),
});
export type DiaryData = z.infer<typeof DiaryDataSchema>;

export interface DayTotals {
  calories_kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number;
  sodium_mg: number;
  /** One row per nutrient, merged by name and unit. */
  micronutrients: DayMicronutrient[];
}

export interface DayMicronutrient {
  name: string;
  unit: string;
  amount: number;
  /** Sum of the daily-value percentages that were known. Null when none were known. */
  percent_dv: number | null;
}
