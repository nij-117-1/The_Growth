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
    id: "pair",
    name: "5th or octave",
    question: "How far apart are the two notes?",
    together: false,
    choices: [interval("Perfect 5th", 7), interval("Octave", 12)],
  },
  {
    id: "easy",
    name: "Easy intervals",
    question: "How far apart are the two notes?",
    together: false,
    choices: [interval("Major 3rd", 4), interval("Perfect 5th", 7), interval("Octave", 12)],
  },
  {
    id: "six",
    name: "Six intervals",
    question: "How far apart are the two notes?",
    together: false,
    choices: [interval("Major 2nd", 2), interval("Major 3rd", 4), interval("Perfect 4th", 5), interval("Perfect 5th", 7), interval("Major 6th", 9), interval("Octave", 12)],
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

/** A well-known tune that starts with the interval, as a memory hook. */
export const HOOKS: Record<string, string> = {
  "Minor 2nd": "the Jaws theme",
  "Major 2nd": "Frère Jacques",
  "Minor 3rd": "Greensleeves",
  "Major 3rd": "When the Saints Go Marching In",
  "Perfect 4th": "Here Comes the Bride",
  Tritone: "The Simpsons theme",
  "Perfect 5th": "Twinkle, Twinkle, Little Star",
  "Major 6th": "My Bonnie Lies over the Ocean",
  Octave: "Somewhere over the Rainbow",
};

/** A root from C3 to B4 and one choice. Never repeats the previous pair. `random` returns [0, 1). */
export function makeQuestion(mode: EarMode, random: () => number, previous?: EarQuestion, focus: readonly string[] = []): EarQuestion {
  let root = 48 + Math.floor(random() * 24);
  let answer = Math.floor(random() * mode.choices.length);
  // Weak answers come up in about half the questions.
  const weak = mode.choices.flatMap((choice, i) => (focus.includes(choice.label) ? [i] : []));
  if (weak.length && random() < 0.5) answer = weak[Math.floor(random() * weak.length)];
  if (previous && previous.root === root && previous.answer === answer) root = 48 + ((root - 48 + 1) % 24);
  return { root, answer };
}
