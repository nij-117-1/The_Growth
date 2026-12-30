import assert from "node:assert/strict";
import { test } from "node:test";
import { nextLevel } from "./levels";

test("each level steps up one notch", () => {
  assert.equal(nextLevel("beginner"), "intermediate");
  assert.equal(nextLevel("intermediate"), "advanced");
});

test("the top level has no step up", () => {
  assert.equal(nextLevel("advanced"), null);
});
