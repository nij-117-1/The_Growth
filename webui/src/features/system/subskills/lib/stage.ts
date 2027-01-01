/**
 * Stage rules for one subskill. Pure: no I/O, no clock. Rules: docs/leveling/GAME_RULES.md, "Subskills".
 * The stage is the difficulty to try next. It is not XP and is never shown as a score.
 */

export const STAGES = ["easy", "normal", "hard", "expert"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABELS: Record<Stage, string> = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };

export const MODES = ["practice", "test"] as const;
export type Mode = (typeof MODES)[number];

/** A set with fewer questions than this does not move the stage. */
export const MIN_SET_QUESTIONS = 3;
/** 70% or more is a good result. Under 40% is a weak one. In between, the stage stays. */
export const GOOD_PERCENT = 70;
export const WEAK_PERCENT = 40;
/** After this many days without an attempt, the app suggests a quick check first. */
export const REFRESH_AFTER_DAYS = 30;

export interface Attempt {
  /** ISO time the result was recorded. */
  at: string;
  /** YYYY-MM-DD */
  day: string;
  /** The stage the attempt was made at. */
  stage: Stage;
  /** Credited result, 0 to 100. */
  percent: number;
  /** Number of questions in a set. Missing for a single task. */
  count?: number;
  mode: Mode;
  /** A hint or an extra try was used, or the answer was shown. Never moves the stage up. */
  helped: boolean;
}

export const rankOf = (stage: Stage): number => STAGES.indexOf(stage);
export const stageAbove = (stage: Stage): Stage | null => STAGES[rankOf(stage) + 1] ?? null;
export const stageBelow = (stage: Stage): Stage | null => STAGES[rankOf(stage) - 1] ?? null;
export const higherStage = (a: Stage, b: Stage): Stage => (rankOf(a) >= rankOf(b) ? a : b);

/** Where to start: the starting check result if there is one, else Easy for a beginner and Normal for everyone else. */
export function startStage(options: { beginner: boolean; checked?: Stage }): Stage {
  if (options.checked) return options.checked;
  return options.beginner ? "easy" : "normal";
}

/** Sets of fewer than MIN_SET_QUESTIONS do not count. A single task always counts. */
export const countsForStage = (attempt: Attempt): boolean =>
  attempt.count === undefined || attempt.count >= MIN_SET_QUESTIONS;

/**
 * The stage after the newest attempt. `history` is oldest first and ends with the attempt to judge.
 * - Up one: the last two counted attempts at this stage are good, with no help, and one of them is Test mode.
 * - An attempt at a harder stage counts for that stage: two good ones there move the person up to it.
 * - Down one: the last two attempts at the current stage are both under 40%.
 * - Otherwise the stage stays.
 */
export function moveStage(current: Stage, history: readonly Attempt[]): Stage {
  const last = history[history.length - 1];
  if (!last || !countsForStage(last)) return current;

  const pair = history.filter((a) => a.stage === last.stage && countsForStage(a)).slice(-2);
  if (pair.length < 2) return current;

  const goodRun =
    pair.every((a) => !a.helped && a.percent >= GOOD_PERCENT) && pair.some((a) => a.mode === "test");
  if (goodRun) {
    if (last.stage === current) return stageAbove(current) ?? current;
    if (rankOf(last.stage) > rankOf(current)) return last.stage;
    return current;
  }

  const weakRun = last.stage === current && pair.every((a) => a.percent < WEAK_PERCENT);
  if (weakRun) return stageBelow(current) ?? current;

  return current;
}

/** True when the last attempt is old enough that a quick check should come first. */
export function needsRefresher(lastDay: string | null, today: string): boolean {
  if (!lastDay) return false;
  const days = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${lastDay}T00:00:00Z`)) / 86_400_000;
  return days >= REFRESH_AFTER_DAYS;
}
