import assert from "node:assert/strict";
import { test } from "node:test";
import { HUNTS, TASKS } from "./ask-ai/content";
import { driveSchema, hours, totals } from "./driving/log";
import { SECTIONS, isComplete } from "./trip/list";
import { dishSchema, stepMinutes } from "../tools/recipe-finder/cookbook/dish";

test("error hunts point at a real sentence", () => {
  assert.ok(TASKS.length > 0);
  for (const hunt of HUNTS) assert.ok(hunt.sentences[hunt.wrong], hunt.id);
});

test("driving totals and input limits", () => {
  const base = { day: "2026-01-02", minutes: 30, conditions: [], skills: [], supervisor: "", note: "", confirmed: false };
  assert.deepEqual(totals([{ ...base, id: "a", conditions: ["Dark"] }, { ...base, id: "b", minutes: 45, confirmed: true }]), { all: 75, confirmed: 45, dark: 30 });
  assert.equal(hours(75), "1 h 15 min");
  assert.ok(driveSchema.safeParse(base).success);
  assert.ok(!driveSchema.safeParse({ ...base, minutes: 0 }).success);
});

test("trip is complete only when fixed and own items are ticked", () => {
  const ticked = SECTIONS.flatMap((s) => s.items.map((i) => i.id));
  assert.ok(isComplete({ id: "x", ticked, own: [] }));
  assert.ok(!isComplete({ id: "x", ticked, own: [{ id: "mine", label: "Adapter" }] }));
});

test("cook mode timer preset and cookbook photo rule", () => {
  assert.equal(stepMinutes("Simmer for 10-12 minutes."), 10);
  assert.equal(stepMinutes("Roast for 1 hour."), 60);
  assert.equal(stepMinutes("Chop the onion."), null);
  const dish = { name: "Soup", total_time: "", steps: [], result: "ok", note: "", photo: "" };
  assert.ok(dishSchema.safeParse(dish).success);
  assert.ok(!dishSchema.safeParse({ ...dish, photo: "https://example.com/a.jpg" }).success);
});
