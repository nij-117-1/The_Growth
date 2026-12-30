/**
 * Run from webui/ with:
 *   node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/memory-helper/lib/progress.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { planProgress } from "./progress";

test("counts done steps out of the plan (happy path)", () => {
  assert.deepEqual(planProgress(3, [0, 2]), { done: 2, total: 3, allDone: false });
});

test("all steps done marks the plan finished", () => {
  assert.deepEqual(planProgress(3, [0, 1, 2]), { done: 3, total: 3, allDone: true });
});

test("no plan or no progress gives zero, never finished (empty state)", () => {
  assert.deepEqual(planProgress(0, []), { done: 0, total: 0, allDone: false });
  assert.deepEqual(planProgress(3, undefined), { done: 0, total: 3, allDone: false });
});

test("indexes outside the plan and repeats are ignored (edge case)", () => {
  assert.deepEqual(planProgress(3, [0, 0, 7, -1, 1.5]), { done: 1, total: 3, allDone: false });
  assert.deepEqual(planProgress(2, [0, 1, 5]), { done: 2, total: 2, allDone: true });
});
