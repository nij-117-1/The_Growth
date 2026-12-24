/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/reader/lib/geometry.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { applyOps, hitMark, layoutPages, mergeRects, pageIndexAt, stackCards } from "./geometry";
import type { Mark } from "../types";

const mark = (over: Partial<Mark>): Mark => ({
  id: "a", page: 1, kind: "highlight", color: "yellow", rects: [], points: [], text: "", comment: "", createdAt: 0, ...over,
});

test("mergeRects joins pieces of one line and keeps separate lines", () => {
  const merged = mergeRects([
    { x: 0.1, y: 0.1, w: 0.2, h: 0.02 },
    { x: 0.3, y: 0.101, w: 0.1, h: 0.02 },
    { x: 0.1, y: 0.14, w: 0.2, h: 0.02 },
  ]);
  assert.equal(merged.length, 2);
  assert.ok(Math.abs(merged[0].w - 0.3) < 1e-9);
});

test("mergeRects does not bridge two columns", () => {
  assert.equal(mergeRects([{ x: 0.1, y: 0.1, w: 0.3, h: 0.02 }, { x: 0.6, y: 0.1, w: 0.3, h: 0.02 }]).length, 2);
});

test("layoutPages and pageIndexAt agree", () => {
  const layout = layoutPages([1.5, 1, 1.5], 100, 10, 20, 30);
  assert.deepEqual(layout.tops, [20, 180, 290]);
  assert.equal(layout.total, 470);
  assert.equal(pageIndexAt(layout, 0), 0);
  assert.equal(pageIndexAt(layout, 200), 1);
  assert.equal(pageIndexAt(layout, 9999), 2);
});

test("stackCards never overlaps", () => {
  assert.deepEqual(stackCards([10, 20, 200], 50, 5), [10, 65, 200]);
});

test("hitMark finds a stroke between its points", () => {
  const ink = mark({ kind: "ink", points: [0.1, 0.1, 0.5, 0.1] });
  assert.ok(hitMark(ink, 0.3, 0.102, 1.4));
  assert.ok(!hitMark(ink, 0.3, 0.2, 1.4));
});

test("applyOps puts and deletes", () => {
  const after = applyOps([mark({})], [{ type: "put", mark: mark({ id: "b" }) }, { type: "delete", id: "a" }]);
  assert.deepEqual(after.map((m) => m.id), ["b"]);
});
