// src/features/tools/recipe-finder/lib/food-list.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_LIST_ITEMS, addFoodItem, foodListText, removeFoodItem, shoppingList } from "./food-list";

test("addFoodItem trims, collapses spaces and ignores blanks", () => {
  assert.deepEqual(addFoodItem(["eggs"], "  lemon   juice "), ["eggs", "lemon juice"]);
  assert.deepEqual(addFoodItem(["eggs"], "   "), ["eggs"]);
});

test("addFoodItem skips case-only duplicates", () => {
  assert.deepEqual(addFoodItem(["Eggs"], "eggs"), ["Eggs"]);
});

test("addFoodItem stops at the list limit", () => {
  const full = Array.from({ length: MAX_LIST_ITEMS }, (_, i) => `item ${i}`);
  assert.equal(addFoodItem(full, "one more").length, MAX_LIST_ITEMS);
});

test("removeFoodItem removes only the chosen position", () => {
  assert.deepEqual(removeFoodItem(["a", "b", "c"], 1), ["a", "c"]);
  assert.deepEqual(removeFoodItem(["a", "b"], 5), ["a", "b"]);
});

test("foodListText joins items with commas", () => {
  assert.equal(foodListText(["eggs", "rice"]), "eggs, rice");
  assert.equal(foodListText([]), "");
});

test("shoppingList merges duplicates across recipes and counts recipes", () => {
  const list = shoppingList([
    { missing_items: ["Lemon", "Feta"] },
    { missing_items: ["lemon", "Olive oil"] },
    { missing_items: ["Feta", "feta"] },
  ]);
  assert.deepEqual(list, [
    { name: "Feta", count: 2 },
    { name: "Lemon", count: 2 },
    { name: "Olive oil", count: 1 },
  ]);
});

test("shoppingList ignores empty entries and returns nothing for no recipes", () => {
  assert.deepEqual(shoppingList([{ missing_items: ["  ", ""] }]), []);
  assert.deepEqual(shoppingList([]), []);
});
