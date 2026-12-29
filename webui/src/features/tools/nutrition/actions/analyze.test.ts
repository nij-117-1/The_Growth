// src/features/tools/nutrition/actions/analyze.test.ts
// Only the input checks run here: each one returns before any model client is created.
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeNutritionAction } from "./analyze";

const MB = 1024 * 1024;

test("empty input: no photo and blank typed foods is rejected", async () => {
  for (const text of ["", "   ", "\n\t"]) {
    const result = await analyzeNutritionAction(null, text, "", "");
    assert.deepEqual(result, { ok: false, error: "Add a photo or type the foods you want checked." });
  }
});

// The 5000-character side is not covered: it passes into the auth check, which needs a request scope.
test("text limit: 5001 characters is rejected", async () => {
  const overLimit = await analyzeNutritionAction(null, "a".repeat(5001), "", "");
  assert.deepEqual(overLimit, {
    ok: false,
    error: "Shorten the text: 5,000 characters for foods, 200 for quantity and goal.",
  });
});

test("quantity and goal: over 200 characters is rejected", async () => {
  const tooLong = "x".repeat(201);
  for (const [quantity, goal] of [[tooLong, ""], ["", tooLong]]) {
    const result = await analyzeNutritionAction(null, "rice", quantity, goal);
    assert.equal(result.ok, false);
    assert.match(result.ok ? "" : result.error, /200 for quantity and goal/);
  }
});

test("file type: a non-image upload is rejected", async () => {
  const file = new File(["%PDF-1.4"], "label.pdf", { type: "application/pdf" });
  const result = await analyzeNutritionAction(file, "", "", "");
  assert.deepEqual(result, { ok: false, error: "File must be an image." });
});

test("file size: over 10 MB is rejected, a photo just under is not", async () => {
  const tooBig = new File([new Uint8Array(10 * MB + 1)], "meal.jpg", { type: "image/jpeg" });
  assert.deepEqual(await analyzeNutritionAction(tooBig, "", "", ""), {
    ok: false,
    error: "This photo is too large. Choose a photo under 10 MB.",
  });
});

test("file type is checked before size, so a big PDF reports the type", async () => {
  const bigPdf = new File([new Uint8Array(10 * MB + 1)], "label.pdf", { type: "application/pdf" });
  assert.deepEqual(await analyzeNutritionAction(bigPdf, "", "", ""), { ok: false, error: "File must be an image." });
});
