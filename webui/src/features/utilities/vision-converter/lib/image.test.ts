import { test } from "node:test";
import assert from "node:assert/strict";
import { fitWithin, MAX_IMAGE_DIMENSION } from "./image";

test("happy path: a landscape photo is scaled so its longest side is the cap", () => {
  assert.deepEqual(fitWithin(3000, 1500, MAX_IMAGE_DIMENSION), { width: 1024, height: 512 });
});

test("happy path: a portrait photo is scaled by its height", () => {
  assert.deepEqual(fitWithin(1000, 4000, MAX_IMAGE_DIMENSION), { width: 256, height: 1024 });
});

test("boundary: an image already within the cap is not enlarged", () => {
  assert.deepEqual(fitWithin(800, 600, MAX_IMAGE_DIMENSION), { width: 800, height: 600 });
});

test("boundary: an image exactly at the cap keeps its size", () => {
  assert.deepEqual(fitWithin(1024, 1024, MAX_IMAGE_DIMENSION), { width: 1024, height: 1024 });
});

test("boundary: a very thin image never collapses to zero pixels", () => {
  const size = fitWithin(10000, 1, MAX_IMAGE_DIMENSION);
  assert.equal(size.width, 1024);
  assert.equal(size.height, 1);
});

test("invalid input: a zero-size image still gives at least one pixel", () => {
  assert.deepEqual(fitWithin(0, 0, MAX_IMAGE_DIMENSION), { width: 1, height: 1 });
});
