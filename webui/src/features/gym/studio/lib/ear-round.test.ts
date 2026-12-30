import { test } from "node:test";
import assert from "node:assert/strict";
import { ROUND_SIZE, choiceForKey, semitoneSpan, summariseRound } from "./ear-round";
import { EAR_MODES } from "./music";

const mode = (id: string) => EAR_MODES.find((item) => item.id === id)!;

test("happy path: a round counts right answers and groups misses by sound, most missed first", () => {
  const summary = summariseRound([
    { label: "Octave", correct: false },
    { label: "Major 3rd", correct: true },
    { label: "Octave", correct: false },
    { label: "Perfect 5th", correct: false },
    { label: "Major 3rd", correct: true },
  ]);
  assert.equal(summary.right, 2);
  assert.equal(summary.total, 5);
  assert.deepEqual(summary.misses, [
    { label: "Octave", count: 2 },
    { label: "Perfect 5th", count: 1 },
  ]);
});

test("the round is as long as the daily ear target", () => {
  assert.equal(ROUND_SIZE, 10);
});

test("empty and all-right rounds have no misses", () => {
  assert.deepEqual(summariseRound([]), { right: 0, total: 0, misses: [] });
  assert.deepEqual(summariseRound([{ label: "Octave", correct: true }]).misses, []);
});

test("keys 1 to the number of answers pick that answer; other keys do nothing", () => {
  assert.equal(choiceForKey("1", 3), 0);
  assert.equal(choiceForKey("3", 3), 2);
  assert.equal(choiceForKey("4", 3), null, "a key past the last answer is ignored");
  assert.equal(choiceForKey("0", 3), null);
  assert.equal(choiceForKey("a", 3), null);
  assert.equal(choiceForKey("Enter", 3), null);
});

test("the gap between notes is signed: up, down or the same note", () => {
  const direction = mode("direction").choices;
  assert.equal(semitoneSpan(direction[0]), 5, "Higher is 5 semitones up");
  assert.equal(semitoneSpan(direction[1]), -5, "Lower is 5 semitones down");
  assert.equal(semitoneSpan(direction[2]), 0, "Same is the same note");
  const octave = mode("easy").choices.find((choice) => choice.label === "Octave")!;
  assert.equal(semitoneSpan(octave), 12);
});
