/** Number sense: mental maths and estimation. */
import { choose, numberOptions } from "./options";
import type { Rng } from "./rng";
import type { Question } from "./types";

export function mentalMaths(rng: Rng, level: number): Question {
  let a: number, b: number, value: number, sum: string, tip: string;
  if (level <= 2) {
    a = rng.int(level === 1 ? 12 : 35, level === 1 ? 49 : 99);
    b = rng.int(11, level === 1 ? 39 : a - 1);
    const minus = level === 2 && rng.int(0, 1) === 1;
    value = minus ? a - b : a + b;
    sum = `${a} ${minus ? "−" : "+"} ${b}`;
    tip = "Work in tens first, then ones.";
  } else if (level === 3) {
    a = rng.int(13, 49);
    b = rng.int(3, 9);
    value = a * b;
    sum = `${a} × ${b}`;
    tip = `Split it: ${a - (a % 10)} × ${b} + ${a % 10} × ${b}.`;
  } else {
    const percent = rng.pick(level === 4 ? [10, 20, 25, 50] : [5, 15, 35, 45]);
    const base = rng.int(2, 24) * 20;
    value = (base * percent) / 100;
    sum = `${percent}% of ${base}`;
    tip = `10% of ${base} is ${base / 10}. Build ${percent}% from that.`;
  }
  return {
    skill: "number",
    kind: "maths",
    prompt: "Work it out in your head.",
    figure: { type: "text", lines: [sum] },
    ...numberOptions(rng, value),
    explain: `${sum} = ${value}. ${tip}`,
  };
}

/** Two leading digits. */
export const roughly = (n: number) => Number(n.toPrecision(2));

export function estimate(rng: Rng, level: number): Question {
  const range = [[11, 29], [21, 59], [41, 99], [101, 499], [201, 999]][level - 1];
  const a = rng.int(range[0], range[1]);
  const b = rng.int(level >= 4 ? 21 : 11, level >= 4 ? 99 : 49);
  const exact = a * b;
  const { list, answer } = choose(rng, roughly(exact), rng.shuffle([0.3, 0.5, 2, 3, 10]).map((f) => roughly(exact * f)), String);
  return {
    skill: "number",
    kind: "estimate",
    prompt: "Which is closest? Estimate, do not calculate exactly.",
    figure: { type: "text", lines: [`${a} × ${b}`] },
    options: list.map((n) => ({ text: n.toLocaleString("en-US") })),
    answer,
    explain: `Round first: about ${roughly(a)} × ${roughly(b)}. The exact result is ${exact.toLocaleString("en-US")}.`,
  };
}
