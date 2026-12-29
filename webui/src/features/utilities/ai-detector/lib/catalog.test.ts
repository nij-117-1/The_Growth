import { test } from "node:test";
import assert from "node:assert/strict";
import { aiDetectorTools } from "./catalog";

test("the catalogue lists one AI Detector entry that points at its route", () => {
  assert.equal(aiDetectorTools.length, 1);
  const [tool] = aiDetectorTools;
  assert.equal(tool.id, "ai-detector");
  assert.equal(tool.href, "/general/ai-detector");
});

test("the catalogue description matches the route metadata", () => {
  assert.equal(
    aiDetectorTools[0].description,
    "Estimate how AI-written a text reads, see why, and rewrite it in a natural voice.",
  );
});
