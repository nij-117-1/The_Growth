/** Labels, examples and timing for the Chord and tune player. Pure. */
import { NOTE_NAMES } from "./music";

export type PlayerKind = "chords" | "notes";

export const EXAMPLES: readonly { kind: PlayerKind; label: string; text: string }[] = [
  { kind: "chords", label: "Pop", text: "C G Am F" },
  { kind: "chords", label: "Minor", text: "Am F C G" },
  { kind: "chords", label: "Jazz", text: "Dm7 G7 Cmaj7" },
  { kind: "chords", label: "Blues", text: "C7 F7 C7 G7" },
  { kind: "notes", label: "Mary had a little lamb", text: "E D C D E E E" },
  { kind: "notes", label: "Ode to Joy", text: "E E F G G F E D C C D E E D D" },
];

/** Note names without octaves, for a chord or note: [48, 52, 55] gives "C E G". */
export function pitchNames(notes: number[]): string {
  return notes.map((note) => NOTE_NAMES[((note % 12) + 12) % 12]).join(" ");
}

/** Seconds one sound lasts at a tempo in beats per minute. A chord lasts two beats, a note one. */
export function soundLength(bpm: number, kind: PlayerKind): number {
  return (60 / bpm) * (kind === "chords" ? 2 : 1);
}
