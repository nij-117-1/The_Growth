/**
 * Tests for RSS read tracking: article keys, storage cleanup, and the cap that keeps
 * the newest reads.
 *
 * Run from webui/:
 *   node -e "require('jiti')(process.cwd())('./src/features/utilities/rss/lib/read-state.test.ts')"
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_KEY_LENGTH, READ_LIMIT, addReadKeys, itemKey, normalizeReadKeys } from "./read-state";

test("an article key joins its feed id and guid", () => {
  assert.equal(itemKey({ feedId: "f1", guid: "post-9" }), "f1|post-9");
});

test("the same guid in two feeds gives two different keys", () => {
  assert.notEqual(itemKey({ feedId: "f1", guid: "x" }), itemKey({ feedId: "f2", guid: "x" }));
});

test("a long guid is cut so the key stays within the storage limit", () => {
  const key = itemKey({ feedId: "00000000-0000-4000-8000-000000000000", guid: "g".repeat(5000) });
  assert.ok(key.length < MAX_KEY_LENGTH);
});

test("normalizeReadKeys keeps only non-empty strings within the length limit", () => {
  const kept = normalizeReadKeys(["a|1", "", 7, null, "b".repeat(MAX_KEY_LENGTH + 1), "c|2"]);
  assert.deepEqual(kept, ["a|1", "c|2"]);
});

test("normalizeReadKeys gives an empty list for a value that is not a list", () => {
  assert.deepEqual(normalizeReadKeys({ not: "a list" }), []);
  assert.deepEqual(normalizeReadKeys(undefined), []);
});

test("addReadKeys appends new keys in order", () => {
  assert.deepEqual(addReadKeys(["a"], ["b", "c"]), ["a", "b", "c"]);
});

test("addReadKeys ignores duplicates in the incoming list", () => {
  assert.deepEqual(addReadKeys([], ["x", "x", "y"]), ["x", "y"]);
});

test("a key read again moves to the end, so it counts as the newest read", () => {
  assert.deepEqual(addReadKeys(["a", "b", "c"], ["a"]), ["b", "c", "a"]);
});

test("addReadKeys keeps only the newest reads when over the limit", () => {
  const current = Array.from({ length: READ_LIMIT }, (_, index) => `old-${index}`);
  const next = addReadKeys(current, ["new-1", "new-2"]);
  assert.equal(next.length, READ_LIMIT);
  assert.equal(next[next.length - 1], "new-2");
  assert.equal(next.includes("old-0"), false);
  assert.equal(next.includes("old-1"), false);
  assert.equal(next.includes("old-2"), true);
});

test("addReadKeys with nothing new returns the same keys", () => {
  assert.deepEqual(addReadKeys(["a", "b"], []), ["a", "b"]);
});
