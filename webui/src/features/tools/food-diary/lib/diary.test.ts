// src/features/tools/food-diary/lib/diary.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { caloriesByDay, dayTotals, lowNutrients, mergeMicronutrients } from "./totals";
import { lastDays, resolveDay, shiftDay, isDayKey } from "./days";
import { DIARY_DAMAGED_MESSAGE, emptyDiary, mealsForDay, parseCalorieTarget, parseDiary, replaceMeal } from "./records";
import type { MealEntry, SupplementEntry } from "../types";

const meal = (over: Partial<MealEntry>): MealEntry => ({
  id: "m1", day: "2026-03-01", time: "08:00", name: "Oats", source: "text", basis: "estimate",
  portion_assumed: "1 bowl", confidence: "medium", notes: [], micronutrients: [], edited: false,
  createdAt: "2026-03-01T08:00:00.000Z", calories_kcal: 300, protein_g: 10, carbs_g: 50, fat_g: 5,
  fibre_g: 6, sodium_mg: 100, ...over,
});

const supplement = (over: Partial<SupplementEntry>): SupplementEntry => ({
  id: "s1", name: "Multivitamin", basis: "label", portion_assumed: "1 tablet", notes: [],
  micronutrients: [], createdAt: "2026-03-01T00:00:00.000Z", ...over,
});

test("days: validates and shifts calendar days", () => {
  assert.equal(isDayKey("2026-02-29"), false);
  assert.equal(isDayKey("2028-02-29"), true);
  assert.equal(shiftDay("2026-03-01", -1), "2026-02-28");
  assert.equal(shiftDay("bad", 1), "bad");
  assert.deepEqual(lastDays("2026-03-02", 3), ["2026-02-28", "2026-03-01", "2026-03-02"]);
});

test("days: uses the device day only when it is close to the server day", () => {
  assert.equal(resolveDay("2026-03-02", "2026-03-01"), "2026-03-02");
  assert.equal(resolveDay("2026-03-09", "2026-03-01"), "2026-03-01");
  assert.equal(resolveDay("nope", "2026-03-01"), "2026-03-01");
});

test("totals: add up meals for the day and keep decimals to one place", () => {
  const totals = dayTotals([meal({ calories_kcal: 300, protein_g: 10.25 }), meal({ id: "m2", calories_kcal: 450, protein_g: 4.5 })], []);
  assert.equal(totals.calories_kcal, 750);
  assert.equal(totals.protein_g, 14.8);
  assert.equal(totals.sodium_mg, 200);
});

test("totals: a multivitamin counts toward every day it is on the shelf", () => {
  const totals = dayTotals([], [supplement({ micronutrients: [{ name: "Vitamin D", amount: 20, unit: "mcg", percent_dv: 100 }] })]);
  assert.equal(totals.calories_kcal, 0);
  assert.deepEqual(totals.micronutrients, [{ name: "Vitamin D", unit: "mcg", amount: 20, percent_dv: 100 }]);
});

test("nutrients merge by name and unit, and daily values add only where known", () => {
  const rows = mergeMicronutrients([
    { micronutrients: [{ name: "Iron", amount: 2, unit: "mg", percent_dv: 10 }, { name: "iron ", amount: 1, unit: "MG", percent_dv: null }] },
    { micronutrients: [{ name: "Vitamin C", amount: 30, unit: "mg", percent_dv: 33 }] },
  ]);
  const iron = rows.find((r) => r.name === "Iron");
  assert.deepEqual(iron, { name: "Iron", unit: "mg", amount: 3, percent_dv: 10 });
  assert.equal(rows.length, 2);
});

test("nutrients with no daily value at all stay null, and only known low values are flagged", () => {
  const rows = mergeMicronutrients([{ micronutrients: [
    { name: "Omega-3", amount: 1, unit: "g", percent_dv: null },
    { name: "Iron", amount: 2, unit: "mg", percent_dv: 20 },
    { name: "Vitamin C", amount: 60, unit: "mg", percent_dv: 66 },
  ] }]);
  assert.equal(rows.find((r) => r.name === "Omega-3")?.percent_dv, null);
  assert.deepEqual(lowNutrients(rows).map((r) => r.name), ["Iron"]);
});

test("history: days with no meals are zero and only that day's meals count", () => {
  const data = { ...emptyDiary(), meals: [meal({ day: "2026-03-01", calories_kcal: 300 }), meal({ id: "x", day: "2026-03-01", calories_kcal: 200 })] };
  assert.deepEqual(caloriesByDay(data, ["2026-02-28", "2026-03-01"]), [
    { day: "2026-02-28", calories_kcal: 0 },
    { day: "2026-03-01", calories_kcal: 500 },
  ]);
});

test("records: a damaged file throws instead of being treated as empty", () => {
  assert.throws(() => parseDiary({ version: 2 }), new Error(DIARY_DAMAGED_MESSAGE));
  assert.equal(parseDiary(emptyDiary()).meals.length, 0);
});

test("records: meals are listed in time order for one day, and edits keep the original time of saving", () => {
  const list = [meal({ id: "a", time: "12:30" }), meal({ id: "b", time: "07:45" }), meal({ id: "c", day: "2026-03-02", time: "06:00" })];
  assert.deepEqual(mealsForDay(list, "2026-03-01").map((m) => m.id), ["b", "a"]);
  const edited = replaceMeal(list, meal({ id: "a", time: "13:00", calories_kcal: 999, createdAt: "later" }));
  assert.equal(edited[0].calories_kcal, 999);
  assert.equal(edited[0].createdAt, "2026-03-01T08:00:00.000Z");
});

test("records: calorie target accepts empty or a whole number in range only", () => {
  assert.equal(parseCalorieTarget(""), null);
  assert.equal(parseCalorieTarget("2000"), 2000);
  assert.throws(() => parseCalorieTarget("1200.5"));
  assert.throws(() => parseCalorieTarget("100"));
});
