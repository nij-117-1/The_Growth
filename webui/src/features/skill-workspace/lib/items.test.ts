/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/skill-workspace/lib/items.test.ts')" */
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_WORKSPACE_ITEMS, isItemKey, normalizeWorkspaces, setItem } from "./items";

test("only in-app paths and plain agent ids are valid keys", () => {
  assert.ok(isItemKey("app:/learning/roadmap?tool=now"));
  assert.ok(isItemKey("agent:builtin-explainer"));
  for (const bad of ["app://evil.example", "app:https://evil.example", "app:/\\evil", "agent:a/b", "other:x", "", 5]) {
    assert.equal(isItemKey(bad), false, String(bad));
  }
});

test("normalizeWorkspaces drops junk and duplicates", () => {
  assert.deepEqual(normalizeWorkspaces({ s1: ["app:/notes", "app:/notes", 3, "bad"], s2: "x" }), { s1: ["app:/notes"] });
  assert.deepEqual(normalizeWorkspaces(null), {});
});

test("setItem keeps order, ignores repeats, and respects the limit", () => {
  assert.deepEqual(setItem(["app:/a"], "app:/b", true), ["app:/a", "app:/b"]);
  assert.deepEqual(setItem(["app:/a"], "app:/a", true), ["app:/a"]);
  assert.deepEqual(setItem(["app:/a", "app:/b"], "app:/a", false), ["app:/b"]);
  const full = Array.from({ length: MAX_WORKSPACE_ITEMS }, (_, i) => `app:/p${i}`);
  assert.equal(setItem(full, "app:/more", true).length, MAX_WORKSPACE_ITEMS);
});
