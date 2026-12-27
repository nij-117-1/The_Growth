/** Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/skill-workspace/lib/items.test.ts')" */
import { test } from "node:test";
import assert from "node:assert/strict";
import { isItemKey, normalizeWorkspaces, setItem, setItems } from "./items";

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

test("setItem keeps order and ignores repeats", () => {
  assert.deepEqual(setItem(["app:/a"], "app:/b", true), ["app:/a", "app:/b"]);
  assert.deepEqual(setItem(["app:/a"], "app:/a", true), ["app:/a"]);
  assert.deepEqual(setItem(["app:/a", "app:/b"], "app:/a", false), ["app:/b"]);
});

test("setItems adds many at once without repeats and removes many", () => {
  assert.deepEqual(setItems(["app:/a"], ["app:/b", "app:/a", "app:/c"], true), ["app:/a", "app:/b", "app:/c"]);
  assert.deepEqual(setItems(["app:/a", "app:/b", "app:/c"], ["app:/a", "app:/c"], false), ["app:/b"]);
});

test("there is no limit on how many items a skill holds", () => {
  const many = Array.from({ length: 500 }, (_, i) => `app:/p${i}`);
  assert.equal(normalizeWorkspaces({ s1: many }).s1.length, 500);
  assert.equal(setItem(many, "app:/more", true).length, 501);
});
