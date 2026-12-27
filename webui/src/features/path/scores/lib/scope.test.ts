import test from "node:test";
import assert from "node:assert/strict";
import type { ScoreDoc } from "../../types";
import { scoresForPath } from "./scope";

const doc: ScoreDoc = {
  metrics: [
    { id: "m1", pathId: "p1", name: "800 m", unit: "s", better: "lower", target: 120 },
    { id: "m2", pathId: "p2", name: "Squat", unit: "kg", better: "higher", target: null },
  ],
  scores: [
    { id: "s1", pathId: "p1", metricId: "m1", value: 125, date: "2026-01-01", note: "" },
    { id: "s2", pathId: "p2", metricId: "m2", value: 80, date: "2026-01-02", note: "" },
  ],
};

test("happy path: shows only the measures and results of the chosen path", () => {
  const got = scoresForPath(doc, "p1");
  assert.deepEqual(got.metrics.map((m) => m.id), ["m1"]);
  assert.deepEqual(got.scores.map((s) => s.id), ["s1"]);
});

test("another path's results do not show, even if a score points at a shared measure id", () => {
  const leaky: ScoreDoc = { ...doc, scores: [...doc.scores, { id: "s3", pathId: "p2", metricId: "m1", value: 99, date: "2026-01-03", note: "" }] };
  assert.deepEqual(scoresForPath(leaky, "p1").scores.map((s) => s.id), ["s1"]);
});

test("empty state: a path with no measures gets empty lists", () => {
  assert.deepEqual(scoresForPath(doc, "new-path"), { metrics: [], scores: [] });
});

test("error path: an empty or partial stored document gives empty lists, not a crash", () => {
  const empty: ScoreDoc = { metrics: [], scores: [] };
  assert.deepEqual(scoresForPath(empty, "p1"), { metrics: [], scores: [] });
  const orphan: ScoreDoc = { metrics: [], scores: [{ id: "x", pathId: "p1", metricId: "gone", value: 1, date: "2026-01-01", note: "" }] };
  assert.deepEqual(scoresForPath(orphan, "p1").scores, []);
});
