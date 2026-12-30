/** Checks the labels, examples and timing used by the Chord and tune player. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseMusic } from "./chords";
import { EXAMPLES, pitchNames, soundLength } from "./progression";

describe("chord and tune player: progression helpers", () => {
  it("names the notes of a chord without octaves", () => {
    assert.equal(pitchNames([48, 52, 55]), "C E G");
    assert.equal(pitchNames([72]), "C");
    assert.equal(pitchNames([66]), "F♯");
  });

  it("gives a chord two beats and a note one beat", () => {
    assert.equal(soundLength(60, "chords"), 2);
    assert.equal(soundLength(120, "notes"), 0.5);
  });

  it("every example reads without skipped words", () => {
    for (const example of EXAMPLES) {
      const result = parseMusic(example.text, example.kind);
      assert.deepEqual(result.bad, [], `${example.label} has unreadable words`);
      assert.ok(result.sounds.length > 0, `${example.label} is empty`);
    }
  });
});
