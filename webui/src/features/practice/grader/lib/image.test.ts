// src/features/practice/grader/lib/image.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_IMAGE_BYTES, imageProblem } from "./image";

test("accepts a small PNG, JPG, or WEBP image (happy path)", () => {
  assert.equal(imageProblem({ type: "image/png", size: 1024 }), null);
  assert.equal(imageProblem({ type: "image/jpeg", size: 2048 }), null);
  assert.equal(imageProblem({ type: "image/webp", size: 4096 }), null);
});

test("accepts an image exactly at the 8 MB limit (boundary)", () => {
  assert.equal(imageProblem({ type: "image/png", size: MAX_IMAGE_BYTES }), null);
});

test("rejects a file that is not an image (error path)", () => {
  assert.match(imageProblem({ type: "application/pdf", size: 100 }) ?? "", /not an image/);
  assert.match(imageProblem({ type: "", size: 100 }) ?? "", /not an image/);
});

test("rejects an image over 8 MB (error path)", () => {
  assert.match(imageProblem({ type: "image/png", size: MAX_IMAGE_BYTES + 1 }) ?? "", /over 8 MB/);
});
