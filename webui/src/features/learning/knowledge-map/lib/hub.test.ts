/**
 * Plain-Node checks for the Maps & Skills list helpers. Run from webui/:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/knowledge-map/lib/hub.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { percentYours, progressLabel, sortRecentFirst, yoursOf } from "./hub";

test("happy path: the most recently changed map comes first", () => {
  const maps = [
    { id: "a", updatedAt: "2026-01-01T10:00:00.000Z" },
    { id: "b", updatedAt: "2026-03-01T10:00:00.000Z" },
    { id: "c", updatedAt: "2026-02-01T10:00:00.000Z" },
  ];
  assert.deepEqual(sortRecentFirst(maps).map((m) => m.id), ["b", "c", "a"]);
});

test("sorting does not change the input array", () => {
  const maps = [
    { id: "a", updatedAt: "2026-01-01T00:00:00.000Z" },
    { id: "b", updatedAt: "2026-02-01T00:00:00.000Z" },
  ];
  sortRecentFirst(maps);
  assert.deepEqual(maps.map((m) => m.id), ["a", "b"]);
});

test("bad dates do not throw and keep their place", () => {
  const maps = [
    { id: "bad", updatedAt: "not a date" },
    { id: "ok", updatedAt: "2026-02-01T00:00:00.000Z" },
  ];
  assert.equal(sortRecentFirst(maps).length, 2);
});

test("yours and percent: 3 of 12 points are written", () => {
  const map = { points: 12, toExplore: 9 };
  assert.equal(yoursOf(map), 3);
  assert.equal(percentYours(map), 25);
});

test("edge: an empty map or a map with no points shows 0%, never NaN", () => {
  assert.equal(percentYours({ points: 0, toExplore: 0 }), 0);
  assert.equal(yoursOf({ points: 0, toExplore: 0 }), 0);
});

test("edge: more points marked to explore than exist never gives negative yours", () => {
  assert.equal(yoursOf({ points: 2, toExplore: 5 }), 0);
  assert.equal(percentYours({ points: 2, toExplore: 5 }), 0);
});

test("labels: one point, all yours, and a mix", () => {
  assert.equal(progressLabel({ points: 1, toExplore: 0 }), "1 point");
  assert.equal(progressLabel({ points: 4, toExplore: 0 }), "4 points, all yours");
  assert.equal(progressLabel({ points: 12, toExplore: 9 }), "12 points: 3 yours, 9 to explore");
});
