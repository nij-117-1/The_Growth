// src/features/tools/food-diary/lib/draft.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildMealInput, draftFromEstimate, draftFromMeal, readNumbers, type MealDraft } from "./draft";
import { localDayKey, localTimeKey } from "./days";
import type { MealEntry, MealEstimate } from "../types";

const estimate: MealEstimate = {
  description: "Oats with banana", basis: "estimate", portion_assumed: "1 bowl", confidence: "medium", notes: ["Milk assumed"],
  micronutrients: [{ name: "Potassium", amount: 400, unit: "mg", percent_dv: 9 }],
  calories_kcal: 350, protein_g: 12, carbs_g: 60, fat_g: 6, fibre_g: 8, sodium_mg: 90,
};

const place = { day: "2026-03-01", time: "08:15" };

test("a draft from an estimate is unedited until a number changes", () => {
  const draft = draftFromEstimate(estimate, "text");
  const unchanged = buildMealInput(draft, place, { source: "text" });
  assert.ok(unchanged.ok);
  assert.equal(unchanged.input.edited, false);
  assert.equal(unchanged.input.calories_kcal, 350);

  const changed: MealDraft = { ...draft, numbers: { ...draft.numbers, calories_kcal: "420" } };
  const result = buildMealInput(changed, place, { source: "text" });
  assert.ok(result.ok);
  assert.equal(result.input.edited, true);
});

test("a blank or out-of-range number is reported, never read as zero", () => {
  const draft = draftFromEstimate(estimate, "photo");
  assert.deepEqual(readNumbers({ ...draft, numbers: { ...draft.numbers, protein_g: "" } }).ok, false);
  const high = readNumbers({ ...draft, numbers: { ...draft.numbers, calories_kcal: "9000" } });
  assert.equal(high.ok, false);
  const comma = readNumbers({ ...draft, numbers: { ...draft.numbers, fat_g: "5,5" } });
  assert.ok(comma.ok);
  assert.equal(comma.values.fat_g, 5.5);
});

test("an edit keeps an earlier edit flag, and needs a name", () => {
  const meal: MealEntry = { ...estimate, id: "m", day: place.day, time: "07:00", name: "Oats", source: "text", edited: true, createdAt: "x" };
  const draft = draftFromMeal(meal);
  const result = buildMealInput(draft, place, { source: meal.source, wasEdited: meal.edited });
  assert.ok(result.ok);
  assert.equal(result.input.edited, true);
  const blank = buildMealInput({ ...draft, name: "  " }, place, { source: "text" });
  assert.equal(blank.ok, false);
});

test("device clock helpers use local time", () => {
  const d = new Date(2026, 2, 5, 9, 4);
  assert.equal(localDayKey(d), "2026-03-05");
  assert.equal(localTimeKey(d), "09:04");
});
