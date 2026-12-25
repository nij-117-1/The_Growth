/** Pure rules for ladder progress. */
import { addDays, dateKey, parseDateKey } from "../../tools/tasks/lib/dates";
import type { Ladder, LadderProgress, SkillsProgress, SkillStep, StepRecord } from "../types";

export const EMPTY: LadderProgress = { checked: false, steps: {} };

/** Reads stored data, dropping anything that is not the expected shape. */
export function normalizeProgress(stored: unknown): SkillsProgress {
  const result: SkillsProgress = {};
  if (!stored || typeof stored !== "object") return result;
  for (const [id, value] of Object.entries(stored as Record<string, Partial<LadderProgress> | null>)) {
    const steps: Record<string, StepRecord> = {};
    for (const [stepId, record] of Object.entries(value?.steps ?? {})) {
      if (record && typeof record.day === "string" && (record.how === "check" || record.how === "real")) steps[stepId] = record;
    }
    result[id] = { checked: value?.checked === true, steps };
  }
  return result;
}

export function summarizeLadder(ladder: Ladder, progress: LadderProgress | undefined, today: string) {
  const records = progress?.steps ?? {};
  const done = ladder.steps.filter((step) => records[step.id]).length;
  const next: SkillStep | null = ladder.steps.find((step) => !records[step.id]) ?? null;
  const due = ladder.steps.filter((step) => {
    const record = records[step.id];
    return record && step.reviewDays && dateKey(addDays(parseDateKey(record.day), step.reviewDays)) <= today;
  });
  const lastDay = Object.values(records).map((record) => record.day).sort().at(-1) ?? null;
  return { done, total: ladder.steps.length, next, due, lastDay, started: done > 0 || progress?.checked === true };
}

/** The start check: ticks become "check" records. Real records are never replaced, in-person steps never ticked. */
export function applyCheck(ladder: Ladder, progress: LadderProgress | undefined, ticked: readonly string[], day: string): LadderProgress {
  const steps = { ...(progress?.steps ?? {}) };
  for (const step of ladder.steps) {
    if (steps[step.id]?.how === "real") continue;
    if (ticked.includes(step.id) && !step.inPerson) steps[step.id] = { day, how: "check" };
    else delete steps[step.id];
  }
  return { checked: true, steps };
}
