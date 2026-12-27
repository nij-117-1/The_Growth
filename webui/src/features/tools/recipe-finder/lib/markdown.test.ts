// src/features/tools/recipe-finder/lib/markdown.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { plainStep, recipesToMarkdown } from "./markdown";
import type { RecipeFinderResult } from "../types";

const result: RecipeFinderResult = {
  detected_items: ["eggs", "spinach"],
  pantry_summary: "Eggs and greens.",
  summary: "Two quick options.",
  recipes: [
    {
      name: "Spinach omelette",
      why_it_fits: "Uses what you have.",
      uses_from_your_items: ["eggs", "spinach"],
      missing_items: [],
      steps: ["1. Whisk the eggs", "- Fold in the spinach"],
      total_time: "10 min",
      difficulty: "easy",
      tips: "",
    },
  ],
};

test("happy path: numbers the steps once and labels the output as AI-generated", () => {
  const md = recipesToMarkdown(result);
  assert.match(md, /## 1\. Spinach omelette/);
  assert.match(md, /^1\. Whisk the eggs$/m, "a model's own number is stripped");
  assert.match(md, /^2\. Fold in the spinach$/m, "a model's bullet is stripped");
  assert.match(md, /AI-generated\. Check ingredients, times, and steps/);
  assert.match(md, /\*\*To buy:\*\* Nothing extra needed\./);
});

test("empty state: with no items found, the output says so instead of listing nothing", () => {
  const md = recipesToMarkdown({ ...result, detected_items: [], recipes: [] });
  assert.match(md, /No food items were identified\./);
  assert.match(md, /AI-generated\./);
});

test("restrictions the user asked for are shown with the hidden-ingredient warning", () => {
  const md = recipesToMarkdown({ ...result, restrictions_used: "vegetarian" });
  assert.match(md, /^> Asked to respect: vegetarian\. AI can miss hidden ingredients/m);
});

test("plainStep leaves a step without a leading number or bullet unchanged", () => {
  assert.equal(plainStep("Heat the pan"), "Heat the pan");
  assert.equal(plainStep("Step 3: Serve hot"), "Serve hot");
});
