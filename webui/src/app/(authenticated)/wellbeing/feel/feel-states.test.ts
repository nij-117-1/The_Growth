/**
 * Empty, error and happy-path rules behind the Feeling Exercises pages.
 * The pure rules live in features/gym/feel/lib (shared with other routes), so the cases sit here.
 * Feeling data is per user and not split by skill, so there is no skill-scope case.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeInner, patterns, whatHelps } from "@/features/gym/feel/lib/calm";
import { normalizeCheckIns } from "@/features/gym/feel/lib/checkins";

test("empty state: a new user with nothing saved gets empty lists, not errors", () => {
  const inner = normalizeInner(undefined);
  assert.deepEqual(inner, { moments: [], ratings: [], notes: [], bounces: [] });
  assert.deepEqual(normalizeCheckIns(undefined), []);
  assert.equal(patterns([], "2026-03-11T00:00:00Z"), null, "patterns wait for ten check-ins");
  assert.deepEqual(whatHelps([]), []);
});

test("error path: damaged stored data is ignored, the page still renders", () => {
  assert.deepEqual(normalizeInner("broken"), { moments: [], ratings: [], notes: [], bounces: [] });
  assert.deepEqual(normalizeInner(null), { moments: [], ratings: [], notes: [], bounces: [] });
  assert.deepEqual(normalizeCheckIns({ not: "a list" }), []);
  // A bounce without its triedAt field is dropped; the good one next to it is kept.
  const data = normalizeInner({
    bounces: [
      { id: "bad", createdAt: "2026-03-01T10:00:00Z", happened: "x", mine: "", notMine: "", next: "y", result: null },
      { id: "ok", createdAt: "2026-03-02T10:00:00Z", happened: "x", mine: "", notMine: "", next: "y", result: null, triedAt: null },
    ],
  });
  assert.deepEqual(data.bounces.map((item) => item.id), ["ok"]);
});

test("happy path: a saved bounce-back keeps its text and starts untried", () => {
  const saved = {
    id: "b1",
    createdAt: "2026-03-01T10:00:00Z",
    happened: "Missed the bus",
    mine: "Left late",
    notMine: "Traffic",
    next: "Set an alarm",
    result: null,
    triedAt: null,
  };
  const data = normalizeInner({ bounces: [saved] });
  assert.equal(data.bounces.length, 1);
  assert.equal(data.bounces[0].happened, "Missed the bus");
  assert.equal(data.bounces[0].triedAt, null);
});

test("happy path: check-ins come back newest first", () => {
  const base = { family: "sad", feeling: "Lonely", intensity: 2, trigger: "", need: "" };
  const list = normalizeCheckIns([
    { ...base, id: "old", createdAt: "2026-01-01T09:00:00Z" },
    { ...base, id: "new", createdAt: "2026-02-01T09:00:00Z" },
  ]);
  assert.deepEqual(list.map((item) => item.id), ["new", "old"]);
});
