/**
 * Classic hand-solvable codes. Pure and client-safe. The app encrypts and marks every message
 * itself, so a puzzle always has a correct answer. The AI never does the encryption.
 */

export const CODE_KINDS = ["reversed", "first-letters", "caesar", "atbash", "numbers", "morse", "polybius"] as const;
export type CodeKind = (typeof CODE_KINDS)[number];

export const MAX_LEVEL = 3;
export type Level = 1 | 2 | 3;

export const LEVELS: Record<Level, { title: string; kinds: readonly CodeKind[] }> = {
  1: { title: "Concealment", kinds: ["reversed", "first-letters"] },
  2: { title: "Letter substitution", kinds: ["caesar", "atbash"] },
  3: { title: "Symbol systems", kinds: ["numbers", "morse", "polybius"] },
};

export const CODE_NAMES: Record<CodeKind, string> = {
  reversed: "Reversed text",
  "first-letters": "First-letter message",
  caesar: "Caesar shift",
  atbash: "Atbash (A↔Z)",
  numbers: "Letter numbers (A=1)",
  morse: "Morse code",
  polybius: "Polybius square",
};

/** Kinds offered in the "which code is it?" list. Level 1 also lists level 2, so there is a real choice. */
export const optionsFor = (level: Level): CodeKind[] =>
  ([1, 2, 3] as const).filter((l) => l <= Math.max(2, level)).flatMap((l) => LEVELS[l].kinds);

export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const MORSE = [
  ".-", "-...", "-.-.", "-..", ".", "..-.", "--.", "....", "..", ".---", "-.-", ".-..", "--",
  "-.", "---", ".--.", "--.-", ".-.", "...", "-", "..-", "...-", ".--", "-..-", "-.--", "--..",
];
/** Five rows of five. J shares a cell with I. */
export const POLYBIUS = "ABCDEFGHIKLMNOPQRSTUVWXYZ";

export function shiftText(text: string, shift: number): string {
  const by = ((shift % 26) + 26) % 26;
  return text.toUpperCase().replace(/[A-Z]/g, (c) => ALPHABET[(ALPHABET.indexOf(c) + by) % 26]);
}

const atbash = (text: string) => text.replace(/[A-Z]/g, (c) => ALPHABET[25 - ALPHABET.indexOf(c)]);

/** Writes each word letter by letter. Words are separated by " / ". */
const spell = (text: string, letter: (c: string) => string, join: string) =>
  text.split(" ").map((word) => [...word].map(letter).join(join)).join(" / ");

/** Report lines per starting letter, for first-letter messages. */
export const LINES: Record<string, string> = {
  A: "All posts reported on schedule.", B: "Badge checks were completed at the gate.", C: "Courier arrived with the usual parcels.",
  D: "Deliveries matched the manifest.", E: "Evening shift took over without remark.", F: "Fuel levels are within limits.",
  G: "Generator test passed this morning.", H: "Heating in the east wing is repaired.", I: "Inventory count is under way.",
  J: "Janitorial staff finished the lower floor.", K: "Keys were returned to the front desk.", L: "Lighting fault logged in the car park.",
  M: "Maintenance visit is booked.", N: "No visitors after closing.", O: "Office supplies were restocked.",
  P: "Printer on floor two is working again.", Q: "Quarterly forms are ready for signing.", R: "Radio check was clear on all channels.",
  S: "Stairwell doors were inspected.", T: "Traffic on the north road was light.", U: "Uniform order has been sent.",
  V: "Vehicle two is due for service.", W: "Weather stayed dry through the night.", X: "X-ray scanner calibration is complete.",
  Y: "Yard gate was locked at dusk.", Z: "Zone four sensors are back online.",
};

export interface Cipher {
  kind: CodeKind;
  /** Upper-case letters and single spaces. */
  plaintext: string;
  /** Caesar shift, otherwise 0. */
  shift: number;
}

export function encrypt({ kind, plaintext, shift }: Cipher): string {
  switch (kind) {
    case "reversed":
      return [...plaintext].reverse().join("");
    case "first-letters":
      return [...plaintext.replaceAll(" ", "")].map((c) => LINES[c]).join("\n");
    case "caesar":
      return shiftText(plaintext, shift);
    case "atbash":
      return atbash(plaintext);
    case "numbers":
      return spell(plaintext, (c) => String(ALPHABET.indexOf(c) + 1), "-");
    case "morse":
      return spell(plaintext, (c) => MORSE[ALPHABET.indexOf(c)], " ");
    case "polybius":
      return spell(plaintext, (c) => {
        const at = POLYBIUS.indexOf(c === "J" ? "I" : c);
        return `${Math.floor(at / 5) + 1}${(at % 5) + 1}`;
      }, " ");
  }
}

/** Spacing, case and punctuation do not count. */
export function sameAnswer(kind: CodeKind, typed: string, plaintext: string): boolean {
  const clean = (value: string) => {
    const letters = value.toUpperCase().replace(/[^A-Z]/g, "");
    return kind === "polybius" ? letters.replaceAll("J", "I") : letters;
  };
  return clean(typed) === clean(plaintext);
}

const HINTS: Record<CodeKind, [string, string]> = {
  reversed: ["Read the last few characters first. Do any look like words?", "The whole message is written back to front."],
  "first-letters": ["The sentences are routine. Look at how each one begins.", "Take the first letter of every line, in order."],
  caesar: ["Look at short words and doubled letters. The pattern of a word survives.", "Every letter moved the same number of places along the alphabet."],
  atbash: ["Compare where the letters sit: early ones may stand for late ones.", "The alphabet is mirrored: A is Z, B is Y, and so on."],
  numbers: ["Check the largest number. What set has that many members?", "Each number is a letter's place in the alphabet."],
  morse: ["There are only two symbols. What system uses short and long?", "This is Morse code. A space separates letters and / separates words."],
  polybius: ["Look at which digits appear in each pair.", "Each pair is a row and a column in a 5×5 alphabet grid. I and J share a cell."],
};

export const MAX_HINTS = 3;

/** Hint 1 says where to look, hint 2 names the method, hint 3 gives the start of the answer. */
export function hintFor(cipher: Cipher, index: number): string {
  if (index < 2) return HINTS[cipher.kind][index];
  const start = cipher.plaintext.split(" ")[0];
  if (cipher.kind === "caesar") return `The shift is ${cipher.shift}: move each letter back ${cipher.shift} places.`;
  return `The answer starts with “${start.slice(0, Math.max(2, Math.ceil(start.length / 2)))}”.`;
}

export function solutionSteps(cipher: Cipher): string[] {
  const method = cipher.kind === "caesar" ? `Move each letter back ${cipher.shift} places.` : HINTS[cipher.kind][1];
  return [`Code: ${CODE_NAMES[cipher.kind]}.`, `Tell: ${HINTS[cipher.kind][0]}`, `Method: ${method}`, `Message: ${cipher.plaintext}`];
}
