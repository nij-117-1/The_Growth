import assert from "node:assert/strict";
import { test } from "node:test";
import { PRESETS, type BodyPreset } from "./presets";
import { moveForRound, roundStates, routineSummary } from "./timer-view";

const preset = (id: string): BodyPreset => {
  const found = PRESETS.find((item) => item.id === id);
  assert.ok(found, `missing preset ${id}`);
  return found;
};

test("exercise timers: the move for a round wraps around the move list", () => {
  const stretch = preset("mobility-5");
  assert.equal(moveForRound(stretch, 1), "Neck, gentle side to side");
  assert.equal(moveForRound(stretch, 7), "Calf stretch, right");
  const walk = preset("walk-run");
  assert.equal(moveForRound(walk, 8), "Run gently");
});

test("exercise timers: during work the current round is marked and later rounds are upcoming", () => {
  assert.deepEqual(roundStates(4, 2, false, false), ["done", "current", "upcoming", "upcoming"]);
});

test("exercise timers: during a rest the round just finished is done", () => {
  assert.deepEqual(roundStates(4, 2, true, false), ["done", "done", "upcoming", "upcoming"]);
});

test("exercise timers: a finished timer shows every round done", () => {
  assert.deepEqual(roundStates(3, 3, false, true), ["done", "done", "done"]);
});

test("exercise timers: a single round is current while it runs", () => {
  assert.deepEqual(roundStates(1, 1, false, false), ["current"]);
});

test("exercise timers: the routine summary gives the rounds and a rounded total", () => {
  assert.equal(routineSummary(preset("mobility-5")), "7 rounds · about 5 min");
  for (const item of PRESETS) {
    assert.match(routineSummary(item), /^\d+ rounds · about \d+ min$/, item.id);
  }
});
