/** The trainers and how each picks a question. */
import { digits, pattern, spot } from "./focus";
import { deduction, matrix, sequence } from "./logic";
import { estimate, mentalMaths } from "./number";
import { createRng, type Rng } from "./rng";
import { findWay, foldPaper, turnShape } from "./spatial";
import { SKILLS, type Question, type Skill } from "./types";

type Generator = (rng: Rng, level: number) => Question;

export const GENERATORS: Record<Skill, Generator[]> = {
  logic: [sequence, matrix, deduction],
  spatial: [turnShape, foldPaper, findWay],
  number: [mentalMaths, estimate],
  focus: [digits, pattern, spot],
};

export const DRILLS = {
  daily: { title: "Daily Mix", blurb: "A short set across all four skills.", skills: SKILLS, length: 8, href: "/gym/think/daily" },
  "pattern-logic": { title: "Pattern and Logic", blurb: "Sequences, picture grids and deduction.", skills: ["logic"], length: 6, href: "/gym/think/pattern-logic" },
  spatial: { title: "Spatial Trainer", blurb: "Turn shapes, fold paper, keep your bearings.", skills: ["spatial"], length: 6, href: "/gym/think/spatial" },
  numbers: { title: "Number Sense", blurb: "Mental maths and quick estimates.", skills: ["number"], length: 6, href: "/gym/think/numbers" },
  "focus-memory": { title: "Focus and Memory", blurb: "Attention and short-term recall.", skills: ["focus"], length: 6, href: "/gym/think/focus-memory" },
} satisfies Record<string, { title: string; blurb: string; skills: readonly Skill[]; length: number; href: string }>;

export type DrillId = keyof typeof DRILLS;
export const isDrillId = (value: string): value is DrillId => Object.hasOwn(DRILLS, value);

export const SKILL_NAMES: Record<Skill, string> = {
  logic: "Pattern and logic",
  spatial: "Spatial",
  number: "Number sense",
  focus: "Focus and memory",
};

/** Question `index` of a session. Skills and question kinds take turns. */
export function buildQuestion(drill: DrillId, seed: number, index: number, levels: Record<Skill, number>): Question {
  const skills: readonly Skill[] = DRILLS[drill].skills;
  const skill = skills[index % skills.length];
  const makers = GENERATORS[skill];
  const turn = Math.floor(index / skills.length) + (seed % makers.length);
  return makers[turn % makers.length](createRng(seed + index * 7919), levels[skill]);
}
