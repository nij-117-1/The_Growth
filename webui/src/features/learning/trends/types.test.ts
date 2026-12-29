// src/features/learning/trends/types.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { TrendsFormSchema, TimeWindowSchema, TIME_WINDOWS } from "./types";

test("TrendsFormSchema trims the topic and applies defaults", () => {
  const form = TrendsFormSchema.parse({ topic: "  Solar power  " });
  assert.equal(form.topic, "Solar power");
  assert.equal(form.time_window, "w");
  assert.equal(form.latest_only, true);
});

test("TrendsFormSchema accepts each time window and keeps latest_only off when asked", () => {
  for (const w of TIME_WINDOWS) {
    const form = TrendsFormSchema.parse({ topic: "Rail travel", time_window: w.value, latest_only: false });
    assert.equal(form.time_window, w.value);
    assert.equal(form.latest_only, false);
  }
});

test("TrendsFormSchema rejects invalid topics", () => {
  const cases: Array<[string, string]> = [
    ["", "at least 2 characters"],
    [" a ", "at least 2 characters"],
    ["x".repeat(201), "under 200 characters"],
  ];
  for (const [topic, message] of cases) {
    const result = TrendsFormSchema.safeParse({ topic });
    assert.equal(result.success, false, `expected topic ${JSON.stringify(topic.slice(0, 10))} to fail`);
    assert.match(result.error!.issues[0].message, new RegExp(message));
  }
});

test("TrendsFormSchema accepts a topic of exactly 200 characters", () => {
  assert.equal(TrendsFormSchema.safeParse({ topic: "x".repeat(200) }).success, true);
});

test("TimeWindowSchema rejects values outside the four SearXNG letters", () => {
  for (const bad of ["", "D", "week", "h", "q"]) {
    assert.equal(TimeWindowSchema.safeParse(bad).success, false, `expected ${JSON.stringify(bad)} to fail`);
  }
  assert.equal(TimeWindowSchema.safeParse("y").success, true);
});
