/**
 * Tests for the cookbook rules: the first cooking time in a step (used to preset the cook-mode timer)
 * and the dish form validation that runs before a dish is saved.
 * Run from webui/ with: node /tmp/opencode/run-test.cjs src/features/tools/recipe-finder/cookbook/dish.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { dishSchema, stepMinutes } from "./dish";

const VALID_PHOTO = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";

const validDish = {
  name: "Spinach omelette",
  total_time: "10 minutes",
  steps: ["Whisk the eggs", "Fold in the spinach"],
  result: "great" as const,
  note: "",
  photo: "",
};

test("stepMinutes: reads the first cooking time in a step, in minutes", () => {
  const cases: [string, number | null][] = [
    ["Simmer for 10 minutes", 10],
    ["Bake for 1 hour", 60],
    ["Roast 2 hrs until tender", 120],
    ["Chill for 45min", 45],
    ["Simmer 10-12 minutes, then stir", 10],
    ["Stir every 5–10 mins", 5],
    ["Rest for 2 to 3 hours", 120],
    ["Set the timer for 600 minutes", 600],
    ["Leave overnight, about 700 minutes", null],
    ["Set the timer for 0 minutes", null],
    ["Serve at room temperature", null],
    ["Add 2 cups of stock", null],
    ["Simmer for 10 minutes then rest 1 hour", 10],
  ];
  for (const [step, expected] of cases) {
    assert.equal(stepMinutes(step), expected, `step: "${step}"`);
  }
});

test("stepMinutes: a decimal time keeps its whole value (1.5 hours is 90 minutes)", () => {
  assert.equal(stepMinutes("Rest the dough for 1.5 hours"), 90);
  assert.equal(stepMinutes("Chill for 0.5 hours"), 30);
});

test("dishSchema: a valid dish parses, and the name and notes are trimmed", () => {
  const parsed = dishSchema.parse({ ...validDish, name: "  Spinach omelette  ", note: "  Too salty  " });
  assert.equal(parsed.name, "Spinach omelette");
  assert.equal(parsed.note, "Too salty");
});

test("dishSchema: invalid input is rejected with a reason", () => {
  const cases: [string, Partial<Record<keyof typeof validDish, unknown>>][] = [
    ["an empty name", { name: "   " }],
    ["a name over 150 characters", { name: "x".repeat(151) }],
    ["an unknown result", { result: "amazing" }],
    ["more than 40 steps", { steps: Array.from({ length: 41 }, (_, i) => `Step ${i}`) }],
    ["a step over 1000 characters", { steps: ["x".repeat(1001)] }],
    ["a note over 1000 characters", { note: "x".repeat(1001) }],
    ["a photo that is not a JPEG data URL", { photo: "https://example.com/dish.jpg" }],
  ];
  for (const [label, override] of cases) {
    assert.equal(dishSchema.safeParse({ ...validDish, ...override }).success, false, label);
  }
});

test("dishSchema: no photo (empty string) is allowed, and a browser-made JPEG thumbnail is allowed", () => {
  assert.equal(dishSchema.safeParse({ ...validDish, photo: "" }).success, true);
  assert.equal(dishSchema.safeParse({ ...validDish, photo: VALID_PHOTO }).success, true);
});
