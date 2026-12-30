import assert from "node:assert/strict";
import test from "node:test";
import { roundMisses, roundRight, roundSteps, type Outcome } from "./round";

const right: Outcome = { ok: true, written: "350", typed: "350" };
const wrong: Outcome = { ok: false, written: "42", typed: "24" };

test("steps show right, wrong, the current question and the rest", () => {
  assert.deepEqual(roundSteps([right, wrong], 5, true), ["right", "wrong", "current", "todo", "todo"]);
});

test("no current step once the round is finished", () => {
  const all = [right, right, wrong, right, right];
  assert.deepEqual(roundSteps(all, 5, false), ["right", "right", "wrong", "right", "right"]);
});

test("an empty round starts with the first question as current", () => {
  assert.deepEqual(roundSteps([], 5, true), ["current", "todo", "todo", "todo", "todo"]);
});

test("counts right answers and lists misses in the order asked", () => {
  const outcomes = [wrong, right, wrong];
  assert.equal(roundRight(outcomes), 1);
  assert.deepEqual(roundMisses(outcomes), [wrong, wrong]);
  assert.deepEqual(roundMisses([right]), []);
});
