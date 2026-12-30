import test from "node:test";
import assert from "node:assert/strict";
import type { Metric } from "../../types";
import { describeChange, progressToTarget } from "./compare";

const metric = (overrides: Partial<Metric>): Metric => ({
  id: "m",
  pathId: "p",
  name: "Measure",
  unit: "pieces",
  better: "higher",
  target: null,
  ...overrides,
});

test("a rise on a higher-is-better measure is a signed, better change", () => {
  assert.deepEqual(describeChange(metric({}), 7, 6), { headline: "+1 pieces", verdict: "better" });
});

test("a fall on a higher-is-better measure is worse", () => {
  assert.deepEqual(describeChange(metric({}), 5, 6), { headline: "−1 pieces", verdict: "worse" });
});

test("a faster time is better when lower is better, even though the number went down", () => {
  const race = metric({ unit: "s", better: "lower" });
  assert.deepEqual(describeChange(race, 125.4, 127.1), { headline: "−1.7 s", verdict: "better" });
  assert.deepEqual(describeChange(race, 127.1, 125.4), { headline: "+1.7 s", verdict: "worse" });
});

test("percent changes are written as points", () => {
  assert.deepEqual(describeChange(metric({ unit: "%" }), 82, 80.5), { headline: "+1.5 points", verdict: "better" });
});

test("no real change is Same, not a zero with a sign", () => {
  assert.deepEqual(describeChange(metric({}), 6, 6.001), { headline: "Same", verdict: "same" });
});

test("progress is zero at the first result and one at the target", () => {
  const up = metric({ target: 10 });
  assert.equal(progressToTarget(up, 4, 4), 0);
  assert.equal(progressToTarget(up, 4, 10), 1);
  assert.equal(progressToTarget(up, 4, 7), 0.5);
});

test("progress works when lower is better, because the target is below the start", () => {
  const race = metric({ unit: "s", better: "lower", target: 120 });
  assert.equal(progressToTarget(race, 130, 125), 0.5);
});

test("progress is capped at one when the target is passed, and at zero when the best is behind the start", () => {
  const up = metric({ target: 10 });
  assert.equal(progressToTarget(up, 4, 12), 1);
  assert.equal(progressToTarget(up, 4, 3), 0);
});

test("no progress without a target, or when the first result already is the target", () => {
  assert.equal(progressToTarget(metric({}), 4, 6), null);
  assert.equal(progressToTarget(metric({ target: 4 }), 4, 4), null);
});
