/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/memory-helper/lib/plan.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { legacyPlanToSteps, toRetentionSteps } from "./plan";

test("passes a structured plan through unchanged (happy path)", () => {
  const steps = [{ when: "Day 1", task: "Recall the hooks." }];
  assert.deepEqual(toRetentionSteps(steps), steps);
});

test("converts a legacy text plan into labelled steps", () => {
  const text = "1. Day 1: Recall the hooks.\n2. Day 3: Test yourself.";
  assert.deepEqual(legacyPlanToSteps(text), [
    { when: "Day 1", task: "Recall the hooks." },
    { when: "Day 3", task: "Test yourself." },
  ]);
});

test("empty input gives no steps (empty state)", () => {
  assert.deepEqual(toRetentionSteps(undefined), []);
  assert.deepEqual(toRetentionSteps(null), []);
  assert.deepEqual(legacyPlanToSteps(""), []);
});

test("a list item without a time label becomes a numbered step", () => {
  assert.deepEqual(legacyPlanToSteps("- Review the set"), [{ when: "Step 1", task: "Review the set" }]);
});

test("values of an unknown shape are rejected to an empty plan (error path)", () => {
  assert.deepEqual(toRetentionSteps(42), []);
  assert.deepEqual(toRetentionSteps({ when: "Day 1" }), []);
});
