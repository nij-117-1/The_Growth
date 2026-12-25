import { test } from "node:test";
import assert from "node:assert/strict";
import { EAR_MODES, makeQuestion, midiToFrequency, noteName } from "./music";

test("frequencies and note names", () => {
  assert.equal(midiToFrequency(69), 440);
  assert.equal(midiToFrequency(81), 880);
  assert.ok(Math.abs(midiToFrequency(60) - 261.6256) < 0.001);
  assert.equal(noteName(60), "C4");
  assert.equal(noteName(69), "A4");
  assert.equal(noteName(47), "B2");
});

test("questions stay in range and do not repeat", () => {
  for (const mode of EAR_MODES) {
    const first = makeQuestion(mode, () => 0);
    assert.deepEqual(first, { root: 48, answer: 0 });
    assert.notDeepEqual(makeQuestion(mode, () => 0, first), first);
    const last = makeQuestion(mode, () => 0.999999);
    assert.deepEqual(last, { root: 71, answer: mode.choices.length - 1 });
  }
});
