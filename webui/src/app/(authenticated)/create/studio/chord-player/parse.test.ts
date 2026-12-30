/** Checks the chord and tune parser used by the Chord and tune player page. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseMusic } from "../../../../../features/gym/studio/lib/chords";

describe("chord and tune player: parseMusic", () => {
  it("reads valid chords into MIDI notes", () => {
    const result = parseMusic("C Am F G", "chords");
    assert.deepEqual(result.bad, []);
    assert.deepEqual(
      result.sounds.map((sound) => sound.name),
      ["C", "Am", "F", "G"],
    );
    assert.deepEqual(result.sounds[0].notes, [48, 52, 55]);
    assert.deepEqual(result.sounds[1].notes, [57, 60, 64]);
  });

  it("reads notes with an octave and a sharp, and defaults to octave 4", () => {
    const result = parseMusic("C5 F#", "notes");
    assert.deepEqual(result.bad, []);
    assert.deepEqual(result.sounds[0].notes, [72]);
    assert.deepEqual(result.sounds[1].notes, [66]);
  });

  it("gives an empty result for empty text (the Play button stays disabled)", () => {
    assert.deepEqual(parseMusic("", "chords"), { sounds: [], bad: [] });
    assert.deepEqual(parseMusic("   ,  |", "notes"), { sounds: [], bad: [] });
  });

  it("skips words it cannot read and keeps the rest", () => {
    const result = parseMusic("H Xyz C", "chords");
    assert.deepEqual(result.bad, ["H", "Xyz"]);
    assert.deepEqual(
      result.sounds.map((sound) => sound.name),
      ["C"],
    );
  });

  it("rejects a chord name as a note, and an octave outside 2 to 6", () => {
    assert.deepEqual(parseMusic("Am C7", "notes").bad, ["Am", "C7"]);
    assert.deepEqual(parseMusic("C7", "notes").bad, ["C7"]);
    assert.deepEqual(parseMusic("H", "chords").bad, ["H"]);
  });
});
