/**
 * Finishing an MCQ set, server-only and without auth (the action checks the user first).
 * Grades against the stored key, records once, then writes the log entry and the subskill result.
 * A failed log or stage write keeps the result and is reported as a warning; Save again repeats it.
 */
import "server-only";
import { recordActivity } from "@/features/activity-log/lib/store";
import { entryXp, resultBand } from "@/features/activity-log/lib/practice-xp";
import { UserFacingError } from "@/lib/action-result";
import type { McqFinished } from "../../../practice/testing-portal/types";
import type { Attempt } from "../../subskills/lib/stage";
import { changeSubskills, readSkillContext } from "../../subskills/lib/store";
import { lastAttempt, recordAttempt } from "../../subskills/lib/subskill-list";
import { gradeSet, type GivenAnswer } from "./grading";
import { setActivityEntry } from "./set-entry";
import { isLate } from "./time";
import { readSet, recordOnce, setPending, type StoredResult, type StoredSet } from "./sets-store";

export interface FinishAnswer {
  selected?: "A" | "B" | "C" | "D";
  wrongTries: number;
  hintUsed: boolean;
  shown: boolean;
}

/** Applies the log entry and the subskill result. Each one that fails stays pending. */
export async function applyEffects(
  user: string,
  set: StoredSet,
  result: StoredResult,
  pending: StoredSet["pending"],
): Promise<{ warnings: string[] }> {
  const warnings: string[] = [];
  const next = { ...pending };

  if (pending.log) {
    const entry = setActivityEntry({
      setId: set.id,
      day: result.day,
      at: result.at,
      difficulty: set.difficulty,
      count: result.count,
      percent: result.percent,
      late: result.late,
    });
    if (entry) {
      const saved = await recordActivity(user, [entry]);
      if (saved) next.log = false;
      else warnings.push("The log could not be saved. Your result is kept. Press Save again.");
    } else {
      next.log = false;
    }
  }

  if (pending.stage && set.skill?.subId) {
    const subId = set.skill.subId;
    const attempt: Attempt = {
      at: result.at,
      day: result.day,
      stage: set.stage ?? "normal",
      percent: result.percent,
      count: result.count,
      mode: set.mode,
      helped: result.helped,
    };
    try {
      await changeSubskills(user, set.skill.id, (list) => recordAttempt(list, subId, attempt));
      next.stage = false;
    } catch (error) {
      // The skill or subskill was archived or deleted: there is nothing left to update.
      if (error instanceof UserFacingError && /not found/i.test(error.message)) next.stage = false;
      else warnings.push("The subskill stage could not be saved. Your result is kept. Press Save again.");
    }
  }

  if (next.log !== pending.log || next.stage !== pending.stage) await setPending(user, set.id, next);
  return { warnings };
}

export function finishedView(result: StoredResult, warnings: string[]): McqFinished {
  return {
    percent: result.percent,
    count: result.count,
    rightCount: result.rightCount,
    helped: result.helped,
    late: result.late,
    xpTotal: result.xpTotal,
    xpWork: result.xpWork,
    xpBonus: result.xpBonus,
    band: result.band,
    previous: result.previous,
    warnings,
  };
}

/** Finishes one set for this user. Safe to call again: the result is recorded once. */
export async function finishSet(user: string, setId: string, answers: FinishAnswer[], now: Date = new Date()): Promise<McqFinished> {
  const set = await readSet(user, setId);
  if (!set) throw new UserFacingError("This set is no longer saved.");

  // Already finished: do not grade again. Only repeat any effect that failed before.
  if (set.status === "recorded" && set.result) {
    const { warnings } = await applyEffects(user, set, set.result, set.pending);
    return finishedView(set.result, warnings);
  }

  if (answers.length !== set.questions.length) throw new UserFacingError("The answers do not match this set.");
  if (set.mode === "test" && answers.some((a) => a.hintUsed || a.wrongTries > 0 || a.shown)) {
    throw new UserFacingError("A test has no hints, retries or shown answers.");
  }

  const late = set.mode === "test" && set.deadline !== null && isLate(now.getTime(), Date.parse(set.deadline));
  const grade = gradeSet(set.questions, answers as GivenAnswer[], set.mode);
  const day = now.toISOString().slice(0, 10);
  const entry = setActivityEntry({
    setId: set.id,
    day,
    at: now.toISOString(),
    difficulty: set.difficulty,
    count: grade.count,
    percent: grade.percent,
    late,
  });
  const xpWork = entry ? 20 : 0;
  const xpTotal = entry ? entryXp(entry) : 0;

  // The last result on this subskill, read before this one is added, for the "last time" line.
  let previous: StoredResult["previous"] = null;
  if (set.skill?.subId) {
    const subId = set.skill.subId;
    const ctx = await readSkillContext(user, set.skill.id).catch(() => null);
    const item = ctx?.items.find((s) => s.id === subId);
    const last = item ? lastAttempt(item) : null;
    if (last) previous = { percent: last.percent, day: last.day, stage: last.stage, mode: last.mode };
  }

  const result: StoredResult = {
    percent: grade.percent,
    count: grade.count,
    rightCount: grade.rightCount,
    helped: grade.helped,
    late,
    xpTotal,
    xpWork,
    xpBonus: entry ? xpTotal - xpWork : 0,
    band: resultBand(grade.percent),
    previous,
    warnings: [],
    at: now.toISOString(),
    day,
  };
  const pending = { log: entry !== null, stage: !late && Boolean(set.skill?.subId) };
  const recorded = await recordOnce(user, set.id, () => ({ ...result, pending }));
  if (!recorded) throw new UserFacingError("This set is no longer saved.");

  const stored = recorded.set.result ?? result;
  const { warnings } = await applyEffects(user, recorded.set, stored, recorded.set.pending);
  return finishedView(stored, warnings);
}
