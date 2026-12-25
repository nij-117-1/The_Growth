// src/features/path/lib/paths.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { normalizePathDoc } from "./paths";
import { readiness } from "./readiness";

const path = { id: "a", goal: "Run fast", field: "Running", pack: "sport", stages: [], stageId: "", createdAt: "x", updatedAt: "x" };
const day = { date: "2026-01-01", sleepHours: 8, soreness: 1, energy: 4, stress: 1, sessionMinutes: null, effort: null, pain: false, note: "" };

test("bad paths are dropped and the active id is repaired", () => {
  const doc = normalizePathDoc({ activeId: "gone", paths: [path, { id: "bad" }] });
  assert.equal(doc.paths.length, 1);
  assert.equal(doc.activeId, "a");
  assert.deepEqual(normalizePathDoc(null), { activeId: null, paths: [] });
});

test("readiness eases the day when the body says so", () => {
  assert.equal(readiness(null), "unknown");
  assert.equal(readiness(day), "normal");
  assert.equal(readiness({ ...day, sleepHours: null, soreness: null, energy: null, stress: null, effort: 5 }), "unknown");
  assert.equal(readiness({ ...day, sleepHours: 4 }), "easy");
  assert.equal(readiness({ ...day, pain: true }), "rest");
});
