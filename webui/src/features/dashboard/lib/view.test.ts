/**
 * Which dashboard opens. Run from webui/:
 * node -e "require('jiti')(process.cwd())('./src/features/dashboard/lib/view.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveView } from "./view";

test("the address wins over the remembered choice, and Overview is the default", () => {
  assert.equal(resolveView("skill", "overview"), "skill");
  assert.equal(resolveView(undefined, "skill"), "skill");
  assert.equal(resolveView(undefined, undefined), "overview");
  assert.equal(resolveView("nonsense", "skill"), "skill");
});

test("the old Focus view opens the Overview", () => {
  assert.equal(resolveView("focus", "skill"), "overview");
  assert.equal(resolveView(undefined, "focus"), "overview");
});
