// src/features/tools/food-diary/lib/draft.ts
/**
 * Pure: the review form's draft. The model's estimate becomes text fields the user can change,
 * and the draft becomes the save input. Numbers that do not parse are reported, not guessed.
 */
import type { MealEntry, MealEstimate, Micronutrient, SupplementEstimate } from "../types";
import type { MealInput } from "./records";

export const NUMBER_FIELDS = [
  { key: "calories_kcal", label: "Calories", unit: "kcal", max: 5000 },
  { key: "protein_g", label: "Protein", unit: "g", max: 500 },
  { key: "carbs_g", label: "Carbs", unit: "g", max: 800 },
  { key: "fat_g", label: "Fat", unit: "g", max: 400 },
  { key: "fibre_g", label: "Fibre", unit: "g", max: 200 },
  { key: "sodium_mg", label: "Sodium", unit: "mg", max: 20000 },
] as const;

export type NumberKey = (typeof NUMBER_FIELDS)[number]["key"];

export interface MealDraft {
  name: string;
  portion: string;
  basis: MealEstimate["basis"];
  confidence: MealEstimate["confidence"];
  notes: string[];
  micronutrients: Micronutrient[];
  numbers: Record<NumberKey, string>;
  /** The numbers as the model first gave them, to detect user edits. Null for a manual entry. */
  estimated: Record<NumberKey, number> | null;
  source: MealInput["source"];
}

export function draftFromEstimate(estimate: MealEstimate, source: MealInput["source"]): MealDraft {
  const numbers = Object.fromEntries(NUMBER_FIELDS.map((f) => [f.key, String(estimate[f.key])])) as Record<NumberKey, string>;
  const estimated = Object.fromEntries(NUMBER_FIELDS.map((f) => [f.key, estimate[f.key]])) as Record<NumberKey, number>;
  return {
    name: estimate.description,
    portion: estimate.portion_assumed,
    basis: estimate.basis,
    confidence: estimate.confidence,
    notes: estimate.notes,
    micronutrients: estimate.micronutrients,
    numbers,
    estimated,
    source,
  };
}

/** An edit starts from the saved numbers, so a change is measured against what was last saved. */
export function draftFromMeal(meal: MealEntry): MealDraft {
  const numbers = Object.fromEntries(NUMBER_FIELDS.map((f) => [f.key, String(meal[f.key])])) as Record<NumberKey, string>;
  const saved = Object.fromEntries(NUMBER_FIELDS.map((f) => [f.key, meal[f.key]])) as Record<NumberKey, number>;
  return {
    name: meal.name,
    portion: meal.portion_assumed,
    basis: meal.basis,
    confidence: meal.confidence,
    notes: meal.notes,
    micronutrients: meal.micronutrients,
    numbers,
    estimated: saved,
    source: meal.source,
  };
}

export type DraftResult = { ok: true; values: Record<NumberKey, number>; edited: boolean } | { ok: false; error: string };

/** Reads the number fields. Blank or non-numeric values are an error. An empty field is not zero. */
export function readNumbers(draft: MealDraft): DraftResult {
  const values = {} as Record<NumberKey, number>;
  for (const field of NUMBER_FIELDS) {
    const text = draft.numbers[field.key].trim().replace(",", ".");
    const value = Number(text);
    if (text === "" || !Number.isFinite(value) || value < 0 || value > field.max) {
      return { ok: false, error: `${field.label} must be a number from 0 to ${field.max.toLocaleString("en")} ${field.unit}.` };
    }
    values[field.key] = Math.round(value * 10) / 10;
  }
  const edited = draft.estimated
    ? NUMBER_FIELDS.some((f) => values[f.key] !== draft.estimated?.[f.key])
    : false;
  return { ok: true, values, edited };
}

export function buildMealInput(
  draft: MealDraft,
  place: { day: string; time: string },
  mode: { source: MealInput["source"]; wasEdited?: boolean },
): { ok: true; input: MealInput } | { ok: false; error: string } {
  const name = draft.name.trim();
  if (!name) return { ok: false, error: "Add a short name for this meal." };
  const numbers = readNumbers(draft);
  if (!numbers.ok) return numbers;
  return {
    ok: true,
    input: {
      day: place.day,
      time: place.time,
      name: name.slice(0, 120),
      source: mode.source,
      basis: draft.basis,
      portion_assumed: draft.portion.trim(),
      confidence: draft.confidence,
      notes: draft.notes,
      micronutrients: draft.micronutrients,
      edited: Boolean(mode.wasEdited) || numbers.edited,
      ...numbers.values,
    },
  };
}

export function supplementDraft(estimate: SupplementEstimate): { name: string; portion: string; notes: string[]; basis: SupplementEstimate["basis"]; micronutrients: Micronutrient[] } {
  return { name: estimate.name, portion: estimate.portion_assumed, notes: estimate.notes, basis: estimate.basis, micronutrients: estimate.micronutrients };
}
