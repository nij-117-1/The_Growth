/** Pure rules for "what to work on next" on the Boxing Coach screen. No server imports. */
import type { TechniqueView } from "../types";

export interface StageProgress {
  passed: number;
  total: number;
}

export interface NextStep {
  /** First open technique in teaching order that is not passed yet, or null. */
  technique: TechniqueView | null;
  passed: number;
  total: number;
  /** True when every technique is passed by self-check. */
  complete: boolean;
}

/** Counts passes and finds the first technique the learner can work on now. */
export function nextStep(techniques: TechniqueView[]): NextStep {
  const total = techniques.length;
  const passed = techniques.filter((t) => t.status === "passed").length;
  const technique = techniques.find((t) => t.status === "ready" || t.status === "drilling") ?? null;
  return { technique, passed, total, complete: total > 0 && passed === total };
}

/** Passed and total counts for one stage. */
export function stageProgress(techniques: TechniqueView[], stage: number): StageProgress {
  const inStage = techniques.filter((t) => t.stage === stage);
  return { passed: inStage.filter((t) => t.status === "passed").length, total: inStage.length };
}

/** Whole percentage for a progress bar, 0 when there is nothing to pass. */
export function percentPassed(passed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((passed / total) * 100)));
}
