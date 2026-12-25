/** Client-safe types of the Think trainers. */
export const SKILLS = ["logic", "spatial", "number", "focus"] as const;
export type Skill = (typeof SKILLS)[number];

export const SHAPES = ["circle", "square", "triangle", "diamond"] as const;
export type Shape = (typeof SHAPES)[number];
export const FILLS = ["outline", "solid", "striped"] as const;
export type Fill = (typeof FILLS)[number];

export type Point = readonly [x: number, y: number];
export interface Tile {
  shape: Shape;
  count: number;
  fill: Fill;
}

/** Something to draw. */
export type Figure =
  | { type: "cells"; cells: Point[] }
  | { type: "grid"; size: number; marks: Point[] }
  | { type: "paper"; size: number; holes: Point[]; folded?: { width: number; height: number; x: number; y: number } }
  | { type: "tile"; tile: Tile }
  | { type: "matrix"; tiles: (Tile | null)[] }
  | { type: "text"; lines: string[] };

export interface Option {
  text?: string;
  figure?: Figure;
}

export const QUESTION_KINDS = [
  "sequence", "matrix", "deduction", "turn", "fold", "way", "maths", "estimate", "digits", "pattern", "spot",
] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

/** Kinds where Timed mode shows and compares answer times. */
export const TIMED_KINDS = ["maths", "estimate", "spot"] as const;
export type TimedKind = (typeof TIMED_KINDS)[number];
export const isTimedKind = (kind: QuestionKind): kind is TimedKind => (TIMED_KINDS as readonly string[]).includes(kind);

/** Longest answer time kept, in milliseconds. */
export const MAX_ANSWER_MS = 600_000;

export interface Question {
  skill: Skill;
  kind: QuestionKind;
  prompt: string;
  figure?: Figure;
  /** Shown first and then hidden (memory questions). */
  study?: { figure: Figure; ms: number };
  options: Option[];
  /** Index of the only correct option, or -1 when the answer is typed. */
  answer: number;
  /** Digits to type, without spaces. Set instead of options (digit memory). */
  recall?: string;
  explain: string;
}
