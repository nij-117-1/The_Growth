import { test } from "node:test";
import assert from "node:assert/strict";
import { explainPhotoAction } from "./explain";

// These cases are refused before the model, the language profile or memory is touched,
// so they run with no network and no saved data.

function formWith(value: unknown): FormData {
  const form = new FormData();
  if (value !== undefined) form.set("photo", value as Blob);
  return form;
}

const JPEG_HEAD = [0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46];

test("no photo in the form is refused with a readable message", async () => {
  const result = await explainPhotoAction(formWith(undefined));
  assert.deepEqual(result, { ok: false, error: "Choose a photo first." });
});

test("a text value in the photo field is refused as not a file", async () => {
  const form = new FormData();
  form.set("photo", "not a file");
  const result = await explainPhotoAction(form);
  assert.equal(result.ok, false);
  assert.equal(result.ok === false && result.error, "Choose a photo first.");
});

test("an empty file is refused", async () => {
  const result = await explainPhotoAction(formWith(new File([], "a.jpg", { type: "image/jpeg" })));
  assert.equal(result.ok, false);
  assert.equal(result.ok === false && result.error, "This image is empty.");
});

test("a file with an unsupported declared type is refused", async () => {
  const file = new File([new Uint8Array(JPEG_HEAD)], "a.gif", { type: "image/gif" });
  const result = await explainPhotoAction(formWith(file));
  assert.equal(result.ok, false);
  assert.equal(result.ok === false && result.error, "Use a JPEG, PNG or WEBP image.");
});

test("a text file renamed to .jpg is refused by its real bytes", async () => {
  const file = new File([new TextEncoder().encode("Hello, this is not a photo")], "a.jpg", { type: "image/jpeg" });
  const result = await explainPhotoAction(formWith(file));
  assert.equal(result.ok, false);
  assert.equal(result.ok === false && result.error, "This file is not a valid JPEG, PNG or WEBP image.");
});
