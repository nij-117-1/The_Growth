// src/features/tools/ingredients/actions/check.test.ts
// Tests the input rules of checkIngredientsAction. Every case here returns before
// the model is called, so no network or AI request is made.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkIngredientsAction } from "./check";

const MB = 1024 * 1024;

function imageFile(sizeBytes: number, type = "image/jpeg"): File {
  return new File([new Uint8Array(sizeBytes)], "label.jpg", { type });
}

test("empty state: no photo and no typed text asks for one of them", async () => {
  const outcome = await checkIngredientsAction(null, "", "");
  assert.deepEqual(outcome, { ok: false, error: "Add a photo or type the ingredients to analyze." });
});

test("empty state: whitespace-only text counts as no input", async () => {
  const outcome = await checkIngredientsAction(null, "   \n\t  ", "palm oil");
  assert.equal(outcome.ok, false);
  assert.equal(outcome.ok === false && outcome.error, "Add a photo or type the ingredients to analyze.");
});

const invalidCases: Array<{ name: string; file: File | null; text: string; avoid: string; error: string }> = [
  {
    name: "text over 5,000 characters is rejected",
    file: null,
    text: "a".repeat(5001),
    avoid: "",
    error: "Shorten the text: 5,000 characters for ingredients, 500 for things to avoid.",
  },
  {
    name: "things-to-avoid over 500 characters is rejected",
    file: null,
    text: "sugar",
    avoid: "b".repeat(501),
    error: "Shorten the text: 5,000 characters for ingredients, 500 for things to avoid.",
  },
  {
    name: "a non-image file is rejected",
    file: new File(["hello"], "notes.txt", { type: "text/plain" }),
    text: "",
    avoid: "",
    error: "File must be an image.",
  },
  {
    name: "a photo over 10 MB is rejected",
    file: imageFile(10 * MB + 1, "image/png"),
    text: "",
    avoid: "",
    error: "This photo is too large. Choose a photo under 10 MB.",
  },
];

for (const c of invalidCases) {
  test(`invalid input: ${c.name}`, async () => {
    const outcome = await checkIngredientsAction(c.file, c.text, c.avoid);
    assert.deepEqual(outcome, { ok: false, error: c.error });
  });
}
