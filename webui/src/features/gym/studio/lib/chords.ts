/** Turns typed chords ("C Am F G") or notes ("C D E G") into MIDI numbers. Pure. */

const ROOTS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUALITIES: Record<string, number[]> = {
  "": [0, 4, 7],
  m: [0, 3, 7],
  "7": [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  maj7: [0, 4, 7, 11],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
};

export const KEY_OF_C = ["C", "Dm", "Em", "F", "G", "Am", "Bdim"];
export const MAX_ITEMS = 64;

export interface Sound {
  name: string;
  /** MIDI numbers that sound together. */
  notes: number[];
}

/** `bad` lists the words that could not be read. Notes may carry an octave (C5); 4 is the default. */
export function parseMusic(text: string, kind: "chords" | "notes"): { sounds: Sound[]; bad: string[] } {
  const sounds: Sound[] = [];
  const bad: string[] = [];
  for (const word of text.split(/[\s,|]+/).filter(Boolean).slice(0, MAX_ITEMS)) {
    const match = /^([A-Ga-g])([#♯b♭]?)(.*)$/.exec(word);
    const rest = match?.[3] ?? "";
    const known = kind === "chords" ? Object.hasOwn(QUALITIES, rest) : /^[2-6]?$/.test(rest);
    if (!match || !known) {
      bad.push(word);
      continue;
    }
    const shift = !match[2] ? 0 : match[2] === "#" || match[2] === "♯" ? 1 : -1;
    const step = ROOTS[match[1].toUpperCase()] + shift;
    const notes = kind === "chords" ? QUALITIES[rest].map((interval) => 48 + step + interval) : [12 * (Number(rest || 4) + 1) + step];
    sounds.push({ name: word, notes });
  }
  return { sounds, bad };
}
