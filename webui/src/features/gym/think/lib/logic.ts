/** Pattern and logic: number sequences, picture grids, ordering deductions. */
import { choose, numberOptions } from "./options";
import type { Rng } from "./rng";
import { FILLS, SHAPES, type Question, type Tile } from "./types";

export function sequence(rng: Rng, level: number): Question {
  const start = rng.int(2, 12);
  const a = rng.int(2, 6);
  const b = a + rng.int(1, 4);
  let terms: number[];
  let rule: string;
  if (level <= 1) {
    terms = Array.from({ length: 6 }, (_, i) => start + a * i);
    rule = `Add ${a} each time.`;
  } else if (level === 2) {
    const factor = rng.int(2, 3);
    terms = Array.from({ length: 6 }, (_, i) => start * factor ** i);
    rule = `Multiply by ${factor} each time.`;
  } else if (level === 3) {
    terms = [start];
    for (let i = 1; i < 7; i++) terms.push(terms[i - 1] + (i % 2 ? a : b));
    rule = `Add ${a}, then add ${b}, and keep alternating.`;
  } else if (level === 4) {
    terms = [start];
    for (let i = 1; i < 6; i++) terms.push(terms[i - 1] + a + (i - 1) * 2);
    rule = `The amount added grows by 2 each time, starting at ${a}.`;
  } else {
    const second = rng.int(30, 60);
    terms = Array.from({ length: 9 }, (_, i) => (i % 2 ? second - b * ((i - 1) / 2) : start + a * (i / 2)));
    rule = `Two patterns take turns: one adds ${a}, the other takes away ${b}.`;
  }
  const next = terms[terms.length - 1];
  const shown = terms.slice(0, -1);
  const last = shown[shown.length - 1];
  return {
    skill: "logic",
    kind: "sequence",
    prompt: "Which number comes next?",
    figure: { type: "text", lines: [`${shown.join(", ")}, ?`] },
    ...numberOptions(rng, next, [last + a, last + (last - shown[shown.length - 2])]),
    explain: `${rule} So the next number is ${next}.`,
  };
}

const tileKey = (t: Tile) => `${t.shape}-${t.count}-${t.fill}`;

export function matrix(rng: Rng, level: number): Question {
  const shapes = rng.shuffle(SHAPES).slice(0, 3);
  const counts = rng.shuffle([1, 2, 3]);
  const fills = rng.shuffle(FILLS);
  const fixedFill = rng.pick(FILLS);
  const at = (row: number, column: number): Tile => ({
    shape: shapes[level >= 4 ? (row + column) % 3 : row],
    count: counts[level >= 5 ? (row + 2 * column) % 3 : column],
    fill: level >= 3 ? fills[(row + column) % 3] : fixedFill,
  });
  const tiles = Array.from({ length: 9 }, (_, i) => at(Math.floor(i / 3), i % 3));
  const correct = tiles[8];
  const wrong = rng.shuffle([
    ...shapes.map((shape) => ({ ...correct, shape })),
    ...counts.map((count) => ({ ...correct, count })),
    ...FILLS.map((fill) => ({ ...correct, fill })),
  ]);
  const { list, answer } = choose(rng, correct, wrong, tileKey);
  const rules = [
    level >= 4 ? "each shape appears once in every row and column" : "each row keeps one shape",
    level >= 5 ? "each row and column has 1, 2 and 3 shapes" : "the number of shapes depends on the column",
    ...(level >= 3 ? ["each row and column has all three fill styles"] : []),
  ];
  return {
    skill: "logic",
    kind: "matrix",
    prompt: "Which tile completes the grid?",
    figure: { type: "matrix", tiles: [...tiles.slice(0, 8), null] },
    options: list.map((tile) => ({ figure: { type: "tile", tile } })),
    answer,
    explain: `Rules: ${rules.join("; ")}. The missing tile is ${correct.count} ${correct.fill} ${correct.shape}${correct.count > 1 ? "s" : ""}.`,
  };
}

const NAMES = ["Ana", "Ben", "Chi", "Dev", "Eli", "Fay", "Gus", "Hana", "Ivo", "Jun", "Kit", "Lou"];
const SCALES = [
  { more: "taller than", less: "shorter than", top: "the tallest", bottom: "the shortest" },
  { more: "older than", less: "younger than", top: "the oldest", bottom: "the youngest" },
  { more: "faster than", less: "slower than", top: "the fastest", bottom: "the slowest" },
];

export function deduction(rng: Rng, level: number): Question {
  const size = [3, 3, 4, 5, 6][level - 1];
  const order = rng.shuffle(NAMES).slice(0, size); // highest first
  const scale = rng.pick(SCALES);
  const clues = rng.shuffle(
    order.slice(0, -1).map((name, i) =>
      level >= 2 && rng.int(0, 1) ? `${order[i + 1]} is ${scale.less} ${name}.` : `${name} is ${scale.more} ${order[i + 1]}.`,
    ),
  );
  const target = level >= 4 ? rng.pick([1, size - 2]) : rng.pick([0, size - 1]);
  const asked =
    target === 0 ? scale.top : target === size - 1 ? scale.bottom : target === 1 ? `second ${scale.top.slice(4)}` : `second ${scale.bottom.slice(4)}`;
  const { list, answer } = choose(rng, order[target], rng.shuffle(order), (name) => name);
  return {
    skill: "logic",
    kind: "deduction",
    prompt: `Who is ${target === 0 || target === size - 1 ? asked : `the ${asked}`}?`,
    figure: { type: "text", lines: clues },
    options: list.map((text) => ({ text })),
    answer,
    explain: `In order, from ${scale.top} to ${scale.bottom}: ${order.join(", ")}.`,
  };
}
