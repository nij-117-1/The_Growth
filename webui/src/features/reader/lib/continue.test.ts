/**
 * Tests for the library's "Continue reading" helpers. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/reader/lib/continue.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pickContinue, readPercent } from "./continue";

test("readPercent: page over pages, rounded and clamped", () => {
  assert.equal(readPercent({ page: 1, pages: 4, openedAt: 1 }), 25);
  assert.equal(readPercent({ page: 3, pages: 4, openedAt: 1 }), 75);
  assert.equal(readPercent({ page: 9, pages: 4, openedAt: 1 }), 100);
});

test("readPercent: unopened or unknown page count is 0, never NaN", () => {
  assert.equal(readPercent({ page: 1, pages: 4, openedAt: null }), 0);
  assert.equal(readPercent({ page: 1, pages: null, openedAt: 5 }), 0);
  assert.equal(readPercent({ page: 1, pages: 0, openedAt: 5 }), 0);
});

test("pickContinue: the most recently opened document, not the first in an unsorted list", () => {
  const docs = [
    { id: "old", openedAt: 100 },
    { id: "new", openedAt: 300 },
    { id: "mid", openedAt: 200 },
  ];
  assert.equal(pickContinue(docs)?.id, "new");
});

test("pickContinue: unopened documents are skipped, so a new upload does not replace the card", () => {
  const docs = [
    { id: "fresh", openedAt: null },
    { id: "read", openedAt: 50 },
  ];
  assert.equal(pickContinue(docs)?.id, "read");
});

test("empty state: nothing opened or an empty library gives no card", () => {
  assert.equal(pickContinue([]), null);
  assert.equal(pickContinue([{ openedAt: null }]), null);
});
