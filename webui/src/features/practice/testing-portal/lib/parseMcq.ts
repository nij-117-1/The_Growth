// src/features/practice/testing-portal/lib/parseMcq.ts
/**
 * Splits a pasted multiple-choice question into its question text and labelled
 * options. Recognises "A)", "A.", "A:", "(A)" and "a " style labels, in order,
 * starting at A. Lines that follow an option are added to that option.
 * Returns null when fewer than two options are found.
 */
import { OPTION_LETTERS, type OptionLetter } from "../types";

export interface ParsedMcq {
  question: string;
  options: Partial<Record<OptionLetter, string>>;
  count: number;
}

const OPTION_LINE = /^\s*\(?([A-Fa-f])[).:]\s+(.+?)\s*$/;

export function parseMcqText(text: string): ParsedMcq | null {
  const questionLines: string[] = [];
  const options: Partial<Record<OptionLetter, string>> = {};
  let found = 0;
  let last: OptionLetter | null = null;

  for (const line of text.split(/\r?\n/)) {
    const match = line.match(OPTION_LINE);
    const letter = match?.[1].toUpperCase() as OptionLetter | undefined;

    if (match && letter === OPTION_LETTERS[found]) {
      options[letter] = match[2];
      last = letter;
      found += 1;
    } else if (last) {
      // A label that is out of order means the layout is unclear. Do not guess.
      if (match) return null;
      // Continuation of the previous option, or a blank line between options.
      const trimmed = line.trim();
      if (trimmed) options[last] = `${options[last]} ${trimmed}`;
    } else {
      questionLines.push(line);
    }
  }

  if (found < 2) return null;
  return { question: questionLines.join("\n").trim(), options, count: found };
}
