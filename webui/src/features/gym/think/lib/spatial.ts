/** Spatial: turning shapes, folding paper, finding your way. */
import { choose } from "./options";
import type { Rng } from "./rng";
import { cellsKey, chiralShape, mirror, rotations } from "./shapes";
import type { Figure, Point, Question } from "./types";

export function turnShape(rng: Rng, level: number): Question {
  const size = [5, 5, 5, 6, 7][level - 1];
  const target = chiralShape(rng, size);
  const turns = rotations(target);
  const correct = rng.pick(turns.slice(1));
  const own = new Set(turns.map(cellsKey));
  const others: Point[][] = [];
  while (others.length < 6) {
    const shape = chiralShape(rng, size);
    if (!own.has(cellsKey(shape))) others.push(shape);
  }
  // Mirror images are the hard wrong answers; easy levels use unrelated shapes.
  const flipped = rng.shuffle(rotations(mirror(target)));
  const mirrors = [0, 1, 2, 3, 3][level - 1];
  const { list, answer } = choose(rng, correct, [...flipped.slice(0, mirrors), ...others], cellsKey);
  return {
    skill: "spatial",
    kind: "turn",
    prompt: "Which option is this shape turned round (not flipped over)?",
    figure: { type: "cells", cells: target },
    options: list.map((cells) => ({ figure: { type: "cells", cells } })),
    answer,
    explain: `The right answer is the shape turned ${turns.findIndex((t) => cellsKey(t) === cellsKey(correct)) * 90}° clockwise. The others are flipped or a different shape.`,
  };
}

const SIZE = 4;
export type Fold = "left" | "right" | "top" | "bottom";

/** All holes after opening the paper. Each fold names the half that stays; undo them in reverse. */
export function unfold(punched: readonly Point[], folds: readonly Fold[]): Point[] {
  let holes = [...punched];
  for (const fold of [...folds].reverse()) {
    const flip = fold === "left" || fold === "right";
    holes = holes.flatMap(([x, y]): Point[] => [[x, y], flip ? [SIZE - 1 - x, y] : [x, SIZE - 1 - y]]);
  }
  return holes;
}

const holeKey = (holes: readonly Point[]) => holes.map(String).sort().join(";");

export function foldPaper(rng: Rng, level: number): Question {
  const sideways: Fold = rng.pick<Fold>(["left", "right"]);
  const upward: Fold = rng.pick<Fold>(["top", "bottom"]);
  const folds: Fold[] = level >= 3 ? rng.shuffle([sideways, upward]) : [rng.pick([sideways, upward])];
  const folded = {
    x: folds.includes("right") ? 2 : 0,
    y: folds.includes("bottom") ? 2 : 0,
    width: folds.some((f) => f === "left" || f === "right") ? 2 : SIZE,
    height: folds.some((f) => f === "top" || f === "bottom") ? 2 : SIZE,
  };
  const inside: Point[] = [];
  for (let y = folded.y; y < folded.y + folded.height; y++)
    for (let x = folded.x; x < folded.x + folded.width; x++) inside.push([x, y]);
  const punched = rng.shuffle(inside).slice(0, level === 1 || level === 3 ? 1 : level >= 5 ? 3 : 2);
  const correct = unfold(punched, folds);
  const all: Point[] = Array.from({ length: SIZE * SIZE }, (_, i): Point => [i % SIZE, Math.floor(i / SIZE)]);
  const shifted = punched.flatMap(([x, y]): Point[] => [[x, y], [(x + 2) % SIZE, y]]);
  const wrong: Point[][] = [
    shifted,
    correct.map(([x, y]): Point => [y, x]),
    punched,
    // Same pattern with one hole moved, so there are always enough wrong answers.
    ...rng.shuffle(all.filter((cell) => !correct.some((h) => String(h) === String(cell)))).map((cell) => [...correct.slice(1), cell]),
  ];
  const { list, answer } = choose(rng, correct, wrong, holeKey);
  const paper = (holes: Point[]): Figure => ({ type: "paper", size: SIZE, holes });
  const moves: Record<Fold, string> = {
    left: "Fold the right half over onto the left.",
    right: "Fold the left half over onto the right.",
    top: "Fold the bottom half up onto the top.",
    bottom: "Fold the top half down onto the bottom.",
  };
  return {
    skill: "spatial",
    kind: "fold",
    prompt: `${folds.map((f) => moves[f]).join(" Then: ")} Holes are punched as shown. What does the paper look like when opened?`,
    figure: { type: "paper", size: SIZE, holes: punched, folded },
    options: list.map((holes) => ({ figure: paper(holes) })),
    answer,
    explain: "Open the folds in reverse order. Each time, every hole gets a mirror copy on the other side of the fold line.",
  };
}

export const HEADINGS = ["North", "East", "South", "West"] as const;
export const TURNS = { "turn right": 1, "turn left": 3, "turn around": 2 } as const;

export function findWay(rng: Rng, level: number): Question {
  const start = rng.int(0, 3);
  const moves = Array.from({ length: level + 1 }, () =>
    rng.pick((level >= 3 ? Object.keys(TURNS) : ["turn right", "turn left"]) as (keyof typeof TURNS)[]),
  );
  const path = moves.reduce((list, move) => [...list, (list[list.length - 1] + TURNS[move]) % 4], [start]);
  const end = path[path.length - 1];
  return {
    skill: "spatial",
    kind: "way",
    prompt: "Which way are you facing at the end?",
    figure: { type: "text", lines: [`You face ${HEADINGS[start]}.`, `You ${moves.join(", then ")}.`] },
    options: HEADINGS.map((text) => ({ text })),
    answer: end,
    explain: `Step by step: ${path.map((h) => HEADINGS[h]).join(" → ")}.`,
  };
}
