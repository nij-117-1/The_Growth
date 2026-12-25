/** Focus and memory: recall a sequence, recall a pattern, spot the odd letters. */
import { choose, numberOptions } from "./options";
import type { Rng } from "./rng";
import type { Point, Question } from "./types";

/** Digits shown at each level. Levels 4 and 5 ask for them in reverse, so 7 there is harder than 8 forwards. */
const DIGIT_SPANS = [4, 6, 8, 7, 9] as const;
export const digitSpan = (level: number) => DIGIT_SPANS[Math.min(DIGIT_SPANS.length, Math.max(1, level)) - 1];

/** What the person typed, without the spaces, commas or dashes used to group digits. */
export const cleanDigits = (input: string) => input.replace(/[\s,.-]/g, "");
export const checkDigits = (input: string, expected: string) => cleanDigits(input) === expected;

export function digits(rng: Rng, level: number): Question {
  const length = digitSpan(level);
  const list = Array.from({ length }, () => rng.int(0, 9));
  const backwards = level >= 4;
  const target = backwards ? [...list].reverse() : list;
  const text = (items: number[]) => items.join(" ");
  return {
    skill: "focus",
    kind: "digits",
    prompt: backwards ? "Type those digits in reverse order." : "Type the digits you saw, in order.",
    study: { figure: { type: "text", lines: [text(list)] }, ms: 1000 + length * 500 },
    options: [],
    answer: -1,
    recall: target.join(""),
    explain: `You saw ${text(list)}${backwards ? `, so in reverse it is ${text(target)}` : ""}. Grouping digits in twos or threes helps.`,
  };
}

const marksKey = (marks: readonly Point[]) => marks.map(String).sort().join(";");

export function pattern(rng: Rng, level: number): Question {
  const size = level >= 3 ? 4 : 3;
  const count = level + 2;
  const all: Point[] = Array.from({ length: size * size }, (_, i): Point => [i % size, Math.floor(i / size)]);
  const shuffled = rng.shuffle(all);
  const marks = shuffled.slice(0, count);
  const empty = shuffled.slice(count);
  // Each wrong answer moves one square.
  const wrong = rng.shuffle(marks.flatMap((_, i) => empty.map((cell) => marks.map((m, j) => (j === i ? cell : m)))));
  const { list, answer } = choose(rng, marks, wrong, marksKey);
  return {
    skill: "focus",
    kind: "pattern",
    prompt: "Which pattern did you see?",
    study: { figure: { type: "grid", size, marks }, ms: 1500 + count * 400 },
    options: list.map((m) => ({ figure: { type: "grid", size, marks: m } })),
    answer,
    explain: "The others have one square moved. It helps to see the squares as one shape, not one by one.",
  };
}

export function spot(rng: Rng, level: number): Question {
  const [target, other] = rng.pick([["b", "d"], ["p", "q"], ["O", "Q"], ["E", "F"], ["6", "9"]]);
  const columns = 8;
  const rows = level + 2;
  const count = rng.int(3, 4 + level * 2);
  const cells = rng.shuffle(Array.from({ length: columns * rows }, (_, i) => (i < count ? target : other)));
  return {
    skill: "focus",
    kind: "spot",
    prompt: `How many times does “${target}” appear?`,
    figure: { type: "text", lines: Array.from({ length: rows }, (_, r) => cells.slice(r * columns, (r + 1) * columns).join(" ")) },
    ...numberOptions(rng, count),
    explain: `There are ${count}. Scanning one row at a time helps you not to miss any.`,
  };
}
