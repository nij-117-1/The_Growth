/** Pure: a plain summary of the last seven days, and recent meals to log again. */
import type { MealEntry } from "../types";
import { lastDays } from "./days";
import { mergeMicronutrients, LOW_DV_PERCENT } from "./totals";

/** NHS: adults should aim for 30 g of fibre a day, and no more than 6 g of salt (2,400 mg sodium). */
export const FIBRE_G = 30;
export const SODIUM_MG = 2400;

const FOODS: Record<string, string> = {
  iron: "beans, lentils, dark leafy greens or meat",
  calcium: "milk, yoghurt, cheese, fortified plant drinks or greens",
  "vitamin c": "citrus fruit, berries, peppers or tomatoes",
  "vitamin d": "oily fish, eggs or fortified foods",
};

export function weekNotes(meals: readonly MealEntry[], day: string): { days: number; notes: string[] } {
  const perDay = lastDays(day, 7)
    .map((key) => meals.filter((meal) => meal.day === key))
    .filter((list) => list.length > 0);
  const days = perDay.length;
  if (days < 3) return { days, notes: [] };
  const count = (test: (list: MealEntry[]) => boolean) => perDay.filter(test).length;
  const sum = (list: MealEntry[], key: "fibre_g" | "sodium_mg") => list.reduce((total, meal) => total + meal[key], 0);
  const notes: string[] = [];
  const low = count((list) => sum(list, "fibre_g") < FIBRE_G);
  if (low > days / 2) notes.push(`Fibre was under ${FIBRE_G} g on ${low} of ${days} days. Try beans, oats, wholegrain bread, fruit or vegetables.`);
  const salty = count((list) => sum(list, "sodium_mg") > SODIUM_MG);
  if (salty > days / 2) notes.push(`Salt was high on ${salty} of ${days} days. Check labels on sauces, snacks and ready meals.`);
  const lows = new Map<string, number>();
  for (const list of perDay) {
    for (const item of mergeMicronutrients(list)) {
      const name = item.name.toLowerCase();
      if (FOODS[name] && item.percent_dv !== null && item.percent_dv < LOW_DV_PERCENT) lows.set(name, (lows.get(name) ?? 0) + 1);
    }
  }
  for (const [name, times] of lows) {
    if (times > days / 2 && notes.length < 4) notes.push(`${name[0].toUpperCase()}${name.slice(1)} looked low on ${times} of ${days} days. Foods with it: ${FOODS[name]}.`);
  }
  return { days, notes };
}

/** The newest meal of each name, most recent first. */
export function recentMeals(meals: readonly MealEntry[], limit = 5): MealEntry[] {
  const seen = new Map<string, MealEntry>();
  for (const meal of [...meals].sort((a, b) => b.day.localeCompare(a.day) || b.time.localeCompare(a.time))) {
    const key = meal.name.toLowerCase();
    if (!seen.has(key)) seen.set(key, meal);
  }
  return [...seen.values()].slice(0, limit);
}
