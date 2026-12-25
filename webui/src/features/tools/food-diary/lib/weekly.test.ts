import assert from "node:assert/strict";
import { test } from "node:test";
import type { MealEntry } from "../types";
import { needsAdvice } from "./records";
import { recentMeals, weekNotes } from "./weekly";

const meal = (day: string, name: string): MealEntry => ({
  id: day + name, day, time: "12:00", name, source: "manual", basis: "estimate", portion_assumed: "", confidence: "low",
  notes: [], micronutrients: [], edited: false, createdAt: "", calories_kcal: 500, protein_g: 0, carbs_g: 0, fat_g: 0, fibre_g: 5, sodium_mg: 100,
});

test("low targets and teenagers need advice", () => {
  assert.equal(needsAdvice(1000, false), true);
  assert.equal(needsAdvice(2000, false), false);
  assert.equal(needsAdvice(2000, true), true);
  assert.equal(needsAdvice(null, true), false);
});

test("week notes wait for three days, and recent meals are not repeated", () => {
  const meals = [meal("2026-12-23", "Rice"), meal("2026-12-24", "rice")];
  assert.deepEqual(weekNotes(meals, "2026-12-25").notes, []);
  assert.match(weekNotes([...meals, meal("2026-12-25", "Dal")], "2026-12-25").notes[0], /Fibre was under 30 g on 3 of 3/);
  assert.equal(recentMeals(meals).length, 1);
});
