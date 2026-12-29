// Checks that model output is cut to the saved-project limits, so a saved project can always
// be edited and restored. Uses fixed input only.
import test from "node:test";
import assert from "node:assert/strict";
import { clampProject } from "./clamp";
import { SavedProjectSchema } from "../types";

const base = {
  title: "  Expense tracker  ",
  description: "  A small tool.  ",
  key_concepts: ["file IO"],
  estimated_hours: 6,
  prerequisites: [],
  deliverables: ["CLI"],
  stretch_goals: [],
};

test("happy path: short fields are trimmed and kept as they are", () => {
  const out = clampProject(base);
  assert.equal(out.title, "Expense tracker");
  assert.equal(out.description, "A small tool.");
  assert.deepEqual(out.key_concepts, ["file IO"]);
  assert.equal(out.estimated_hours, 6);
});

test("empty state: empty lists stay empty", () => {
  const out = clampProject({ ...base, key_concepts: [], deliverables: [] });
  assert.deepEqual(out.key_concepts, []);
  assert.deepEqual(out.deliverables, []);
});

test("boundary: text cut to its limit ends with an ellipsis and is exactly that long", () => {
  const cases = [
    { field: "title", max: 200 },
    { field: "description", max: 2000 },
  ] as const;
  for (const { field, max } of cases) {
    const out = clampProject({ ...base, [field]: "a".repeat(max + 50) });
    assert.equal(out[field].length, max, field);
    assert.ok(out[field].endsWith("…"), field);
  }
});

test("boundary: text exactly at the limit is not cut", () => {
  const out = clampProject({ ...base, title: "t".repeat(200) });
  assert.equal(out.title, "t".repeat(200));
});

test("boundary: list items are cut to 300 characters and empty items are dropped", () => {
  const out = clampProject({ ...base, prerequisites: ["   ", "b".repeat(400)] });
  assert.deepEqual(out.prerequisites.length, 1);
  assert.equal(out.prerequisites[0].length, 300);
});

test("boundary: lists keep at most 50 items", () => {
  const items = Array.from({ length: 80 }, (_, i) => `item ${i}`);
  const out = clampProject({ ...base, stretch_goals: items });
  assert.equal(out.stretch_goals.length, 50);
  assert.equal(out.stretch_goals[0], "item 0");
});

test("boundary: estimated hours are rounded, kept at least 1 and at most 10000", () => {
  const cases: Array<[number, number]> = [
    [0, 1],
    [-5, 1],
    [0.4, 1],
    [6.6, 7],
    [20000, 10000],
    [10000, 10000],
  ];
  for (const [input, expected] of cases) {
    assert.equal(clampProject({ ...base, estimated_hours: input }).estimated_hours, expected, String(input));
  }
});

test("empty state: missing or null hours are left as they are", () => {
  assert.equal(clampProject({ ...base, estimated_hours: null }).estimated_hours, null);
  assert.equal(clampProject({ ...base, estimated_hours: undefined }).estimated_hours, undefined);
});

test("round trip: a heavily over-long model result still passes the saved-project schema", () => {
  const out = clampProject({
    title: "T".repeat(500),
    description: "D".repeat(5000),
    key_concepts: Array.from({ length: 70 }, () => "k".repeat(999)),
    estimated_hours: 99999,
    prerequisites: [],
    deliverables: [],
    stretch_goals: [],
  });
  const parsed = SavedProjectSchema.safeParse({
    ...out,
    id: "x",
    owner: "alice@example.com",
    comments: [],
    status: "not_started",
    completedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  });
  assert.equal(parsed.success, true);
});
