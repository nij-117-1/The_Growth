// src/features/tools/nutrition/lib/history.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { HISTORY_LIMIT, addCheck, checkLabel, parseHistory, type NutritionCheckEntry } from "./history";
import type { NutritionAnalysis } from "../types";

const result: NutritionAnalysis = {
  items_checked: ["1 banana", "200 ml milk"],
  nutrients: [],
  vitamin_highlights: [],
  likely_gaps: [],
  cautions: [],
  summary: "Light breakfast.",
  health_score: 3,
};

function entry(id: string, overrides: Partial<NutritionCheckEntry> = {}): NutritionCheckEntry {
  return { id, savedAt: "2026-12-30T08:00:00.000Z", label: "1 banana, 200 ml milk", score: 3, result, ...overrides };
}

test("happy path: the label joins the foods checked", () => {
  assert.equal(checkLabel(result), "1 banana, 200 ml milk");
});

test("edge: no foods gives a fixed label, and long lists are cut", () => {
  assert.equal(checkLabel({ ...result, items_checked: [] }), "Food check");
  const long = checkLabel({ ...result, items_checked: ["x".repeat(80)] });
  assert.equal(long.length, 60);
  assert.ok(long.endsWith("…"));
});

test("addCheck puts the newest first and replaces an entry with the same id", () => {
  const list = addCheck([entry("a"), entry("b")], entry("c"));
  assert.deepEqual(list.map((item) => item.id), ["c", "a", "b"]);
  const again = addCheck(list, entry("a", { label: "new" }));
  assert.deepEqual(again.map((item) => item.id), ["a", "c", "b"]);
  assert.equal(again[0].label, "new");
});

test("addCheck keeps only the most recent HISTORY_LIMIT checks", () => {
  let list: NutritionCheckEntry[] = [];
  for (let i = 0; i < HISTORY_LIMIT + 3; i++) list = addCheck(list, entry(`id-${i}`));
  assert.equal(list.length, HISTORY_LIMIT);
  assert.equal(list[0].id, `id-${HISTORY_LIMIT + 2}`);
});

test("parseHistory keeps valid entries and skips damaged ones", () => {
  const raw = [
    entry("good"),
    { id: "no-result", savedAt: "x" },
    { id: 7, savedAt: "x", result },
    "not an object",
    null,
  ];
  const parsed = parseHistory(raw);
  assert.deepEqual(parsed.map((item) => item.id), ["good"]);
});

test("parseHistory accepts older saved results that lack the newer fields", () => {
  const older = { ...result };
  const [item] = parseHistory([{ id: "old", savedAt: "x", result: older }]);
  assert.equal(item.label, "1 banana, 200 ml milk");
  assert.equal(item.score, 3);
});

test("parseHistory returns an empty list for anything that is not an array", () => {
  assert.deepEqual(parseHistory(null), []);
  assert.deepEqual(parseHistory({ id: "x" }), []);
});
