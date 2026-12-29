import { test } from "node:test";
import assert from "node:assert/strict";
import { convertImageAction } from "./convert";

const jpeg = (base64: string) => ({ image: { mimeType: "image/jpeg", base64 }, instruction: "" });

test("error path: an image over the size limit is rejected before any model or storage call", async () => {
  const result = await convertImageAction(jpeg("A".repeat(1_400_001)));
  assert.deepEqual(result, { ok: false, error: "This image is too large. Try a smaller image." });
});

test("error path: a non-JPEG payload is rejected before any model call", async () => {
  const result = await convertImageAction({ image: { mimeType: "image/png", base64: "AAAA" }, instruction: "" });
  assert.deepEqual(result, { ok: false, error: "This image could not be read. Choose it again." });
});
