/**
 * What the MCQ form needs to know about a subskill before a set is made. Pure.
 */
import { testGate, type TestGate } from "./gate";
import { STAGE_LABELS, type Stage } from "../../subskills/lib/stage";
import { lastAttempt, type SubSkill } from "../../subskills/lib/subskill-list";

export type Difficulty = 1 | 2 | 3 | 4;

export const STAGE_DIFFICULTY: Record<Stage, Difficulty> = { easy: 1, normal: 2, hard: 3, expert: 4 };

export interface McqSubskillContext {
  id: string;
  name: string;
  stage: Stage;
  stageLabel: string;
  difficulty: Difficulty;
  last: { percent: number; day: string; stage: Stage; mode: string; helped: boolean } | null;
  gate: TestGate;
}

export interface McqContext {
  skill: { id: string; name: string };
  /** Active subskills, in the saved order. */
  subskills: { id: string; name: string; stage: Stage }[];
  selected: McqSubskillContext | null;
}

export function subskillContext(item: SubSkill): McqSubskillContext {
  const last = lastAttempt(item);
  return {
    id: item.id,
    name: item.name,
    stage: item.stage,
    stageLabel: STAGE_LABELS[item.stage],
    difficulty: STAGE_DIFFICULTY[item.stage],
    last: last
      ? { percent: last.percent, day: last.day, stage: last.stage, mode: last.mode, helped: last.helped }
      : null,
    gate: testGate(item.history),
  };
}
