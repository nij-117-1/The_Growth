// src/features/learning/one-percent/lib/journey.test.ts
// Run from webui/: node -e "require('jiti')(process.cwd(), { alias: { '@': process.cwd() + '/src' } })('./src/features/learning/one-percent/lib/journey.test.ts')"
import assert from "node:assert/strict";
import { test } from "node:test";
import { journeyFor } from "./journey";

test("a new path starts at the coach step, with the answers already done", () => {
  const journey = journeyFor({ learnerMessages: 0, hasPlan: false, practiceDays: 0 });
  assert.deepEqual(
    journey.steps.map((s) => [s.id, s.done, s.current]),
    [
      ["answers", true, false],
      ["coach", false, true],
      ["plan", false, false],
      ["practice", false, false],
    ],
  );
  assert.match(journey.next, /coach/i);
});

test("after a reply the next step is the plan", () => {
  const journey = journeyFor({ learnerMessages: 2, hasPlan: false, practiceDays: 0 });
  const current = journey.steps.find((s) => s.current);
  assert.equal(current?.id, "plan");
  assert.match(journey.next, /build your plan/i);
});

test("with a plan but no practice, the next step is today's action", () => {
  const journey = journeyFor({ learnerMessages: 3, hasPlan: true, practiceDays: 0 });
  assert.equal(journey.steps.find((s) => s.current)?.id, "practice");
  assert.match(journey.next, /today/i);
});

test("once every step is done, practice stays current and the next line keeps going", () => {
  const journey = journeyFor({ learnerMessages: 4, hasPlan: true, practiceDays: 5 });
  assert.ok(journey.steps.every((s) => s.done));
  assert.equal(journey.steps.filter((s) => s.current).length, 1);
  assert.equal(journey.steps.find((s) => s.current)?.id, "practice");
  assert.match(journey.next, /keep going/i);
});

test("exactly one step is current at every stage", () => {
  const stages = [
    { learnerMessages: 0, hasPlan: false, practiceDays: 0 },
    { learnerMessages: 1, hasPlan: false, practiceDays: 0 },
    { learnerMessages: 1, hasPlan: true, practiceDays: 0 },
    { learnerMessages: 1, hasPlan: true, practiceDays: 1 },
  ];
  for (const stage of stages) {
    const journey = journeyFor(stage);
    assert.equal(journey.steps.filter((s) => s.current).length, 1, JSON.stringify(stage));
  }
});
