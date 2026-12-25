// src/features/tools/food-diary/lib/totals.ts
/** Pure: adds up one day's meals and supplements. Supplements count toward every day. */
import type { DayMicronutrient, DayTotals, DiaryData, Micronutrient, MealEntry, SupplementEntry } from "../types";

/** Daily-value percent below this counts as "low so far" (matches the checker's 50% rule). */
export const LOW_DV_PERCENT = 50;

type NutrientSource = Pick<MealEntry, "micronutrients">;

const keyOf = (item: Micronutrient) => `${item.name.trim().toLowerCase()}|${item.unit.trim().toLowerCase()}`;

/** Merges nutrients by name and unit. Amounts and daily-value percentages add up across items. */
export function mergeMicronutrients(sources: readonly NutrientSource[]): DayMicronutrient[] {
  const merged = new Map<string, DayMicronutrient & { dvKnown: boolean }>();
  for (const source of sources) {
    for (const item of source.micronutrients) {
      const key = keyOf(item);
      const row = merged.get(key) ?? { name: item.name.trim(), unit: item.unit.trim(), amount: 0, percent_dv: null, dvKnown: false };
      row.amount = roundTo(row.amount + item.amount, 2);
      if (item.percent_dv !== null) {
        row.percent_dv = roundTo((row.percent_dv ?? 0) + item.percent_dv, 0);
        row.dvKnown = true;
      }
      merged.set(key, row);
    }
  }
  return [...merged.values()]
    .map(({ dvKnown: _ignored, ...row }) => row)
    .sort((a, b) => (b.percent_dv ?? -1) - (a.percent_dv ?? -1) || a.name.localeCompare(b.name));
}

export function dayTotals(meals: readonly MealEntry[], supplements: readonly SupplementEntry[]): DayTotals {
  const sum = (pick: (m: MealEntry) => number) => roundTo(meals.reduce((total, m) => total + pick(m), 0), 1);
  return {
    calories_kcal: Math.round(sum((m) => m.calories_kcal)),
    protein_g: sum((m) => m.protein_g),
    carbs_g: sum((m) => m.carbs_g),
    fat_g: sum((m) => m.fat_g),
    fibre_g: sum((m) => m.fibre_g),
    sodium_mg: Math.round(sum((m) => m.sodium_mg)),
    micronutrients: mergeMicronutrients([...meals, ...supplements]),
  };
}

/** Nutrients with a known daily-value percent under the low threshold, lowest first. */
export function lowNutrients(micronutrients: readonly DayMicronutrient[]): DayMicronutrient[] {
  return micronutrients
    .filter((n) => n.percent_dv !== null && n.percent_dv < LOW_DV_PERCENT)
    .sort((a, b) => (a.percent_dv ?? 0) - (b.percent_dv ?? 0));
}

/** Calories per day for the last N days, for the history chart. Days with no meals are 0. */
export function caloriesByDay(data: DiaryData, days: readonly string[]): { day: string; calories_kcal: number }[] {
  return days.map((day) => ({
    day,
    calories_kcal: Math.round(data.meals.filter((m) => m.day === day).reduce((t, m) => t + m.calories_kcal, 0)),
  }));
}

export function roundTo(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}
