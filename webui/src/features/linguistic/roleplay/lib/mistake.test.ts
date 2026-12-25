import { test } from "node:test";
import assert from "node:assert/strict";
import { mistakeFrom } from "./mistake";

test("records only a real correction", () => {
  assert.equal(mistakeFrom("Hello there", "", "x"), null);
  assert.equal(mistakeFrom("Hello there", "hello there.", "x"), null);
  assert.equal(mistakeFrom("I has a dog", "I have a dog", "verb")?.right, "I have a dog");
  assert.equal(mistakeFrom("a", "b".repeat(501), ""), null);
});
