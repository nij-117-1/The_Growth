/** Notes, intervals, chords and ear training questions. Pure. */

export const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];

/** Equal temperament, A4 (MIDI 69) = 440 Hz. */
export const midiToFrequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
export const noteName = (midi: number) => `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;

export interface Choice {
  label: string;
  /** Semitones above the root, in playing order. */
  steps: number[];
}

export interface EarMode {
  id: string;
  name: string;
  question: string;
  /** Notes sound together instead of one after another. */
  together: boolean;
  choices: Choice[];
}

const interval = (label: string, semitones: number): Choice => ({ label, steps: [0, semitones] });

export const EAR_MODES: EarMode[] = [
  {
    id: "direction",
    name: "Higher or lower",
    question: "Is the second note higher, lower or the same?",
    together: false,
    choices: [interval("Higher", 5), interval("Lower", -5), interval("Same", 0)],
  },
  {
    id: "easy",
    name: "Easy intervals",
    question: "How far apart are the two notes?",
    together: false,
    choices: [interval("Major 3rd", 4), interval("Perfect 5th", 7), interval("Octave", 12)],
  },
  {
    id: "intervals",
    name: "All intervals",
    question: "How far apart are the two notes?",
    together: false,
    choices: ["Minor 2nd", "Major 2nd", "Minor 3rd", "Major 3rd", "Perfect 4th", "Tritone", "Perfect 5th", "Minor 6th", "Major 6th", "Minor 7th", "Major 7th", "Octave"].map((label, i) => interval(label, i + 1)),
  },
  {
    id: "chords",
    name: "Chords",
    question: "What kind of chord is this?",
    together: true,
    choices: [
      { label: "Major", steps: [0, 4, 7] },
      { label: "Minor", steps: [0, 3, 7] },
      { label: "Diminished", steps: [0, 3, 6] },
      { label: "Augmented", steps: [0, 4, 8] },
    ],
  },
];

export interface EarQuestion {
  root: number;
  answer: number;
}

/** A root from C3 to B4 and one choice. Never repeats the previous pair. `random` returns [0, 1). */
export function makeQuestion(mode: EarMode, random: () => number, previous?: EarQuestion): EarQuestion {
  let root = 48 + Math.floor(random() * 24);
  const answer = Math.floor(random() * mode.choices.length);
  if (previous && previous.root === root && previous.answer === answer) root = 48 + ((root - 48 + 1) % 24);
  return { root, answer };
}
