import { test } from "node:test";
import assert from "node:assert/strict";
import { findExercise } from "../catalog";
import { createExercises } from "./exercises";

const reinvent = createExercises.find((exercise) => exercise.id === "create-reinvent");
const MOVES = ["Swap", "Remove", "Reverse", "Combine"] as const;

test("Reinvent It is registered and reachable at /gym/x/create-reinvent", () => {
  assert.ok(reinvent, "create-reinvent exists in createExercises");
  assert.strictEqual(findExercise("create-reinvent"), reinvent);
  assert.equal(findExercise("create-reinvent-missing"), undefined);
});

test("Reinvent It has the screen settings it needs", () => {
  assert.ok(reinvent);
  assert.equal(reinvent.app, "create");
  assert.equal(reinvent.title, "Reinvent It");
  assert.equal(reinvent.minutes, 8);
  assert.equal(reinvent.input, "text", "the change is described in words");
  assert.equal(reinvent.usesField, true, "asks for the person's field");
  assert.ok(!reinvent.askStuck, "does not ask what feels stuck");
  assert.ok(!reinvent.private, "feedback is offered, not save-only");
});

test("Reinvent It AI instructions name the four moves and the field", () => {
  assert.ok(reinvent);
  for (const word of ["swap", "remove", "reverse", "combine"]) {
    assert.match(reinvent.challenge, new RegExp(word), `challenge names the move: ${word}`);
  }
  assert.match(reinvent.challenge, /one move/);
  assert.match(reinvent.challenge, /field if given/);
  assert.match(reinvent.coach, /another move/, "coach suggests the next move to try");
});

test("Reinvent It starters are usable with no AI", () => {
  assert.ok(reinvent);
  assert.ok(reinvent.starters.length >= 5, "at least five ready-made tasks");
  assert.equal(new Set(reinvent.starters).size, reinvent.starters.length, "no duplicate starters");
});

test("each Reinvent It starter opens with one of the four moves and ends a sentence", () => {
  assert.ok(reinvent);
  const moveStart = /^(Swap|Remove|Reverse|Combine): /;
  for (const starter of reinvent.starters) {
    assert.equal(starter, starter.trim(), `no outer spaces: ${starter}`);
    assert.ok(starter.length >= 15 && starter.length <= 200, `length of: ${starter}`);
    assert.ok(!/[\r\n]/.test(starter), `one line: ${starter}`);
    assert.match(starter, moveStart, `starts with a move label: ${starter}`);
    assert.match(starter, /[.?!”]$/, `ends a sentence: ${starter}`);
  }
});

test("Reinvent It starters cover every move at least once", () => {
  assert.ok(reinvent);
  for (const move of MOVES) {
    assert.ok(
      reinvent.starters.some((starter) => starter.startsWith(`${move}: `)),
      `at least one ${move} starter`,
    );
  }
});
