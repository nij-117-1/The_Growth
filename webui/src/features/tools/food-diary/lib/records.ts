// src/features/tools/food-diary/lib/records.ts
/**
 * Pure: builds, checks, and reads the diary records. Nothing here touches the disk.
 * A stored file that does not match the schema throws, so a later save cannot overwrite it.
 */
import { z } from "zod";
import { DiaryDataSchema, MealEntrySchema, SupplementEntrySchema, type DiaryData, type MealEntry, type SupplementEntry } from "../types";

export const DIARY_DAMAGED_MESSAGE = "Your food diary could not be read. Nothing was changed.";

export function emptyDiary(): DiaryData {
  return { version: 1, consentAt: null, calorieTarget: null, meals: [], supplements: [] };
}

/** Parses the stored document. A missing file is handled by the caller (use emptyDiary). */
export function parseDiary(raw: unknown): DiaryData {
  const result = DiaryDataSchema.safeParse(raw);
  if (!result.success) throw new Error(DIARY_DAMAGED_MESSAGE);
  return result.data;
}

/** What the browser may send for a meal. The server adds the id and the time it was saved. */
export const MealInputSchema = MealEntrySchema.omit({ id: true, createdAt: true });
export type MealInput = z.infer<typeof MealInputSchema>;

export const SupplementInputSchema = SupplementEntrySchema.omit({ id: true, createdAt: true });
export type SupplementInput = z.infer<typeof SupplementInputSchema>;

export function buildMeal(input: MealInput, id: string, createdAt: string): MealEntry {
  return { ...input, id, createdAt };
}

export function buildSupplement(input: SupplementInput, id: string, createdAt: string): SupplementEntry {
  return { ...input, id, createdAt };
}

/** Replaces one meal by id. Returns the list unchanged when the id is not found. */
export function replaceMeal(meals: readonly MealEntry[], next: MealEntry): MealEntry[] {
  return meals.map((meal) => (meal.id === next.id ? { ...next, createdAt: meal.createdAt } : meal));
}

/** Meals for one day, ordered by time. */
export function mealsForDay(meals: readonly MealEntry[], day: string): MealEntry[] {
  return meals.filter((meal) => meal.day === day).sort((a, b) => a.time.localeCompare(b.time));
}

/** NICE (UK): 800 to 1,200 kcal a day is a low-energy diet, under 800 a very-low-energy one. Both need professional advice. */
export const LOW_TARGET_KCAL = 1200;
export const LOW_TARGET_MESSAGE =
  "That is very low. Under 1,200 kcal a day, or any target under 18, should only be used when a doctor or dietitian has advised it. Tick the box if one has.";

/** True when the target must not be saved without that advice. */
export const needsAdvice = (target: number | null, teen: boolean) => target !== null && (teen || target < LOW_TARGET_KCAL);

/** Calorie target from a form value. Empty clears it. Anything else must be a whole number in range. */
export function parseCalorieTarget(value: unknown): number | null {
  if (value === null || value === "" || value === undefined) return null;
  const n = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(n) || n < 500 || n > 10_000) throw new Error("Enter a daily target between 500 and 10,000 kcal.");
  return n;
}
