/**
 * Signal Desk test bench: ways to try a suspicion on a message. Each one rewrites any text the same
 * way, coded or not, so it never gives away the key. Pure and client-safe.
 */
import { ALPHABET, encrypt, shiftText } from "./ciphers";

export const PROBES = [
  { id: "reverse", label: "Read backwards" },
  { id: "initials", label: "First letters" },
  { id: "mirror", label: "Mirror A↔Z" },
  { id: "shift", label: "Shift back" },
  { id: "numbers", label: "Numbers to letters" },
] as const;
export type Probe = (typeof PROBES)[number]["id"];

/** A run such as 8-5-12, when every number in it is a letter's place. Otherwise it is left alone. */
const spellRun = (run: string) => {
  const places = run.split("-").map(Number);
  return places.every((n) => n >= 1 && n <= 26) ? places.map((n) => ALPHABET[n - 1]).join("") : run;
};

export function probe(id: Probe, text: string, shift = 3): string {
  switch (id) {
    case "reverse":
      return [...text].reverse().join("");
    case "initials": {
      // Line by line for a report, word by word for a single line.
      const parts = text.includes("\n") ? text.split("\n") : text.split(/\s+/);
      return parts.map((part) => part.trim().charAt(0)).join("");
    }
    case "mirror":
      return encrypt({ kind: "atbash", plaintext: text.toUpperCase(), shift: 0 });
    case "shift":
      return shiftText(text, -shift);
    case "numbers":
      return text.replace(/\d+(?:-\d+)*/g, spellRun);
  }
}
