import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_VISION_STATE, parseSavedState } from "./persistence";

test("empty state: nothing stored gives an empty instruction and no result", () => {
  assert.deepEqual(parseSavedState(undefined), EMPTY_VISION_STATE);
  assert.deepEqual(parseSavedState(null), EMPTY_VISION_STATE);
  assert.deepEqual(parseSavedState({}), { instruction: "", markdownOutput: null });
});

test("happy path: a saved Markdown result is read back", () => {
  assert.deepEqual(parseSavedState({ instruction: "", markdownOutput: "# Notes" }), {
    instruction: "",
    markdownOutput: "# Notes",
  });
});

test("error path: wrongly typed fields fall back to defaults", () => {
  const bad = { instruction: 7, markdownOutput: { text: "x" } };
  assert.deepEqual(parseSavedState(bad), { instruction: "", markdownOutput: null });
});

test("error path: arrays and primitives are not treated as saved state", () => {
  for (const value of [[], "text", 3, true]) {
    assert.deepEqual(parseSavedState(value), EMPTY_VISION_STATE);
  }
});
