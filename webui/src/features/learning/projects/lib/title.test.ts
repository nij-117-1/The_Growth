// Checks the title key used to skip duplicate saves and to exclude repeated titles.
import test from "node:test";
import assert from "node:assert/strict";
import { titleKey } from "./title";

test("titleKey: ignores case and surrounding spaces", () => {
  assert.equal(titleKey("Todo App"), titleKey("  todo app "));
});

test("titleKey: different titles get different keys", () => {
  assert.notEqual(titleKey("Todo App"), titleKey("Todo API"));
});

test("titleKey: empty or blank titles give an empty key, which save skips", () => {
  assert.equal(titleKey("   "), "");
});
