/**
 * Tests for the What Can I Cook? action's input checks. Every case here fails validation, so the action
 * returns before it reaches the model. No model is called and no network is used.
 * Run from webui/ with: node /tmp/opencode/run-test.cjs src/features/tools/recipe-finder/actions/find-recipes.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { findRecipesAction } from "./find-recipes";

const preferences = { meal: "Dinner", max_time: "30 minutes", skill: "Beginner", servings: "2", diet: "", cuisine: "" };
const MB = 1024 * 1024;

test("empty input: with no photo and no typed items, the user is asked for one of them", async () => {
  for (const itemsText of ["", "   \n\t  "]) {
    assert.deepEqual(await findRecipesAction(null, itemsText, preferences), {
      ok: false,
      error: "Add a photo or list the food you have.",
    });
  }
});

test("boundary: a food list over 2,000 characters is refused, after trimming", async () => {
  const outcome = await findRecipesAction(null, `  ${"a".repeat(2001)}  `, preferences);
  assert.deepEqual(outcome, { ok: false, error: "Shorten the food list to 2,000 characters or fewer." });
});

test("invalid file: a non-image upload is refused before it is read", async () => {
  const pdf = new File([new Uint8Array([37, 80, 68, 70])], "fridge.pdf", { type: "application/pdf" });
  assert.deepEqual(await findRecipesAction(pdf, "", preferences), { ok: false, error: "File must be an image." });
});

test("boundary: a photo just over 10 MB is refused before it is read", async () => {
  const tooBig = new File([new Uint8Array(10 * MB + 1)], "big.jpg", { type: "image/jpeg" });
  assert.deepEqual(await findRecipesAction(tooBig, "", preferences), {
    ok: false,
    error: "This photo is too large. Choose a photo under 10 MB.",
  });
});
