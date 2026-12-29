/**
 * Legacy text plans: markup, numbering styles, continuation lines and stray text.
 * Run from webui/ with: node /tmp/opencode/run-test.cjs src/features/learning/memory-helper/lib/plan-markup.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { legacyPlanToSteps } from "./plan";

test("strips bold and code markup from the time label and the task (table)", () => {
  const cases: Array<[string, unknown]> = [
    ["- **Day 1:** Recall the hooks.", { when: "Day 1", task: "Recall the hooks." }],
    ["- Day 2: Use `code` terms.", { when: "Day 2", task: "Use code terms." }],
  ];
  for (const [text, expected] of cases) {
    assert.deepEqual(legacyPlanToSteps(text), [expected], text);
  }
});

test("accepts ')' and '*' list markers and a 'Week' label", () => {
  assert.deepEqual(legacyPlanToSteps("1) Week 2: Quiz yourself."), [{ when: "Week 2", task: "Quiz yourself." }]);
  assert.deepEqual(legacyPlanToSteps("* After 2 days: Read it aloud."), [{ when: "After 2 days", task: "Read it aloud." }]);
});

test("only the first colon splits the label, so a colon in the task is kept", () => {
  assert.deepEqual(legacyPlanToSteps("1. Day 1: Review: the three hooks."), [
    { when: "Day 1", task: "Review: the three hooks." },
  ]);
});

test("a wrapped line joins the step above it", () => {
  const text = "1. Day 1: Recall the hooks\n   and say them aloud.\n2. Day 3: Test yourself.";
  assert.deepEqual(legacyPlanToSteps(text), [
    { when: "Day 1", task: "Recall the hooks and say them aloud." },
    { when: "Day 3", task: "Test yourself." },
  ]);
});

test("text before the first list item has no step to join, so it is dropped", () => {
  assert.deepEqual(legacyPlanToSteps("Here is your plan:\n1. Day 1: Go."), [{ when: "Day 1", task: "Go." }]);
});

test("numbers each unlabelled item by its position in the plan", () => {
  assert.deepEqual(legacyPlanToSteps("- First thing\n- Day 3: Middle\n- Last thing"), [
    { when: "Step 1", task: "First thing" },
    { when: "Day 3", task: "Middle" },
    { when: "Step 3", task: "Last thing" },
  ]);
});
