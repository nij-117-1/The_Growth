/** Checks chord and note parsing (chords.ts) used by the Chord and tune player. */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { KEY_OF_C, MAX_ITEMS, parseMusic } from "./chords";

const chordNotes = (text: string) => parseMusic(text, "chords").sounds[0]?.notes;
const noteNumber = (text: string) => parseMusic(text, "notes").sounds[0]?.notes;

describe("chords: chord qualities", () => {
  const cases: Array<[string, number[]]> = [
    ["C", [48, 52, 55]],
    ["Cm", [48, 51, 55]],
    ["C7", [48, 52, 55, 58]],
    ["Cm7", [48, 51, 55, 58]],
    ["Cmaj7", [48, 52, 55, 59]],
    ["Cdim", [48, 51, 54]],
    ["Caug", [48, 52, 56]],
    ["Csus2", [48, 50, 55]],
    ["Csus4", [48, 53, 55]],
  ];
  for (const [chord, expected] of cases) {
    it(`builds ${chord} from the root C`, () => {
      assert.deepEqual(chordNotes(chord), expected);
    });
  }

  it("accepts every chord in the key of C button row", () => {
    const result = parseMusic(KEY_OF_C.join(" "), "chords");
    assert.deepEqual(result.bad, []);
    assert.equal(result.sounds.length, KEY_OF_C.length);
  });
});

describe("chords: roots, accidentals and case", () => {
  const cases: Array<[string, number[]]> = [
    ["c", [48, 52, 55]],
    ["D", [50, 54, 57]],
    ["F#", [54, 58, 61]],
    ["B♭", [58, 62, 65]],
    ["Bb", [58, 62, 65]],
    ["Cb", [47, 51, 54]],
    ["c#m", [49, 52, 56]],
  ];
  for (const [chord, expected] of cases) {
    it(`reads ${chord}`, () => {
      assert.deepEqual(chordNotes(chord), expected);
    });
  }

  it("keeps the name as typed", () => {
    assert.equal(parseMusic("c#m", "chords").sounds[0].name, "c#m");
  });
});

describe("chords: invalid input", () => {
  const invalid = ["Cmaj", "Cadd9", "Cx", "Cconstructor", "#C", "123", "C7x", "C5"];
  for (const word of invalid) {
    it(`rejects ${word} as a chord`, () => {
      assert.deepEqual(parseMusic(word, "chords"), { sounds: [], bad: [word] });
    });
  }
});

describe("notes: octaves and accidentals", () => {
  const cases: Array<[string, number]> = [
    ["C", 60],
    ["D", 62],
    ["B", 71],
    ["C2", 36],
    ["A4", 69],
    ["C5", 72],
    ["C6", 84],
    ["F#", 66],
    ["Db", 61],
    ["Bb3", 58],
    ["Cb4", 59],
    ["B#4", 72],
  ];
  for (const [note, expected] of cases) {
    it(`reads ${note} as MIDI ${expected}`, () => {
      assert.deepEqual(noteNumber(note), [expected]);
    });
  }

  it("accepts the unicode sharp and flat signs", () => {
    assert.deepEqual(noteNumber("F♯"), [66]);
    assert.deepEqual(noteNumber("B♭"), [70]);
  });
});

describe("notes: invalid octaves and chord names", () => {
  const invalid = ["C1", "C7", "C0", "C10", "Am", "C7x", "Cm", "Cmaj7"];
  for (const word of invalid) {
    it(`rejects ${word} as a note`, () => {
      assert.deepEqual(parseMusic(word, "notes"), { sounds: [], bad: [word] });
    });
  }
});

describe("parseMusic: separators and limits", () => {
  it("splits on spaces, commas and bars", () => {
    const result = parseMusic("C,G|Am  F", "chords");
    assert.deepEqual(result.bad, []);
    assert.deepEqual(
      result.sounds.map((sound) => sound.name),
      ["C", "G", "Am", "F"],
    );
  });

  it("returns nothing for blank or separator-only text", () => {
    for (const text of ["", "   ", ",|, ", "\n\t"]) {
      assert.deepEqual(parseMusic(text, "chords"), { sounds: [], bad: [] });
      assert.deepEqual(parseMusic(text, "notes"), { sounds: [], bad: [] });
    }
  });

  it(`reads at most ${MAX_ITEMS} words and ignores the rest`, () => {
    const text = Array.from({ length: MAX_ITEMS + 10 }, () => "C").join(" ");
    const result = parseMusic(text, "chords");
    assert.equal(result.sounds.length, MAX_ITEMS);
    assert.deepEqual(result.bad, []);
  });

  it("reads exactly MAX_ITEMS words without dropping any", () => {
    const text = Array.from({ length: MAX_ITEMS }, () => "G").join(" ");
    assert.equal(parseMusic(text, "chords").sounds.length, MAX_ITEMS);
  });
});
