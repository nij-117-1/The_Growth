import assert from "node:assert/strict";
import { test } from "node:test";
import { dishSchema, stepMinutes } from "../tools/recipe-finder/cookbook/dish";

test("cook mode timer preset and cookbook photo rule", () => {
  assert.equal(stepMinutes("Simmer for 10-12 minutes."), 10);
  assert.equal(stepMinutes("Roast for 1 hour."), 60);
  assert.equal(stepMinutes("Chop the onion."), null);
  const dish = { name: "Soup", total_time: "", steps: [], result: "ok", note: "", photo: "" };
  assert.ok(dishSchema.safeParse(dish).success);
  assert.ok(!dishSchema.safeParse({ ...dish, photo: "https://example.com/a.jpg" }).success);
});
