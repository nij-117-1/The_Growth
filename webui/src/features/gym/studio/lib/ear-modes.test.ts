import { test } from "node:test";
import assert from "node:assert/strict";
import { EAR_MODES, HOOKS, makeQuestion, type EarMode } from "./music";

// Same shape as the activity check in studio/actions.ts (logStudioAction). Keep in step with it.
const SAVABLE_ACTIVITY = /^(ear|rhythm|colour|figure|record)(\.[A-Za-z0-9 ]+){0,2}$/;

/** Scripted random numbers, so each question is fully predictable. */
const scripted = (...values: number[]) => {
  let i = 0;
  return () => values[i++];
};

const modeById = (id: string): EarMode => EAR_MODES.find((mode) => mode.id === id)!;

test("every ear mode has a unique id and unique answer labels", () => {
  const ids = EAR_MODES.map((mode) => mode.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const mode of EAR_MODES) {
    const labels = mode.choices.map((choice) => choice.label);
    assert.equal(new Set(labels).size, labels.length, `duplicate label in ${mode.id}`);
    assert.ok(labels.length >= 2, `${mode.id} needs at least two answers`);
  }
});

test("every answer can be saved: its activity name passes the server check and fits 40 characters", () => {
  for (const mode of EAR_MODES) {
    for (const choice of mode.choices) {
      const activity = `ear.${mode.id}.${choice.label}`;
      assert.match(activity, SAVABLE_ACTIVITY, `${activity} would be rejected by the server`);
      assert.ok(activity.length <= 40, `${activity} is longer than 40 characters`);
    }
  }
});

test("interval answers start on the root and stay within an octave, rising or falling", () => {
  for (const mode of EAR_MODES.filter((item) => !item.together)) {
    for (const choice of mode.choices) {
      assert.equal(choice.steps[0], 0, `${mode.id} / ${choice.label} must start on the root`);
      assert.equal(choice.steps.length, 2, `${mode.id} / ${choice.label} should be two notes`);
      assert.ok(Math.abs(choice.steps[1]) <= 12, `${mode.id} / ${choice.label} is wider than an octave`);
    }
  }
});

test("chord answers stack notes above the root and are all different", () => {
  const chords = modeById("chords");
  assert.equal(chords.together, true);
  const shapes = chords.choices.map((choice) => choice.steps.join(","));
  assert.equal(new Set(shapes).size, shapes.length);
  for (const choice of chords.choices) {
    assert.equal(choice.steps[0], 0);
    assert.deepEqual([...choice.steps].sort((a, b) => a - b), choice.steps);
  }
});

test("every memory hook belongs to an answer in some mode, so no hook is orphaned", () => {
  const labels = new Set(EAR_MODES.flatMap((mode) => mode.choices.map((choice) => choice.label)));
  for (const key of Object.keys(HOOKS)) {
    assert.ok(labels.has(key), `hook "${key}" has no matching answer`);
  }
});

test("weak answers are asked about in about half the questions when they are in this mode", () => {
  const mode = modeById("easy");
  // Random: root 0 (C3), answer 0 (Major 3rd), then the weak-chance roll, then the weak pick.
  const weakRoll = (roll: number) => makeQuestion(mode, scripted(0, 0, roll, 0.99), undefined, ["Octave"]);
  assert.deepEqual(weakRoll(0.1), { root: 48, answer: 2 });
  assert.deepEqual(weakRoll(0.49), { root: 48, answer: 2 });
  assert.deepEqual(weakRoll(0.5), { root: 48, answer: 0 });
  assert.deepEqual(weakRoll(0.9), { root: 48, answer: 0 });
});

test("with several weak answers, one of them is picked by the last roll", () => {
  const mode = modeById("easy");
  const focus = ["Major 3rd", "Octave"];
  assert.deepEqual(makeQuestion(mode, scripted(0, 0.9, 0.1, 0), undefined, focus), { root: 48, answer: 0 });
  assert.deepEqual(makeQuestion(mode, scripted(0, 0.9, 0.1, 0.99), undefined, focus), { root: 48, answer: 2 });
});

test("weak answers from another mode are ignored", () => {
  const mode = modeById("pair");
  // "Tritone" is not in the pair mode, so the answer stays as rolled.
  assert.deepEqual(makeQuestion(mode, scripted(0, 0, 0.1, 0.99), undefined, ["Tritone"]), { root: 48, answer: 0 });
});

test("no focus list gives the plain random question", () => {
  const mode = modeById("six");
  assert.deepEqual(makeQuestion(mode, scripted(0.5, 0.99), undefined, []), { root: 60, answer: 5 });
});

test("a question never repeats the previous root and answer, even when a weak answer is forced", () => {
  const mode = modeById("pair");
  const previous = { root: 48, answer: 1 };
  const next = makeQuestion(mode, scripted(0, 0.9, 0.1, 0.99), previous, ["Octave"]);
  assert.notDeepEqual(next, previous);
  assert.equal(next.root, 49);
  assert.equal(next.answer, 1);
});
