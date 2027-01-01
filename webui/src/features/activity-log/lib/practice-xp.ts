/**
 * XP for practice with a difficulty, and help (hints and extra tries). Pure: no I/O, no clock.
 * Rules: docs/leveling/GAME_RULES.md, section "XP". Change both together.
 *
 * Entries without a difficulty keep today's XP (PROOF_XP), so old totals do not move.
 */
import { DIFFICULTIES, type ActivityEntry, type Difficulty, type Proof, type ShownMode } from "../types";

/** Today's XP by proof. Kept for every entry that has no difficulty. */
export const PROOF_XP: Record<Proof, number> = { measured: 30, session: 20, self: 5 };

/** The work itself, once it is finished, before any bonus. */
export const WORK_XP = 20;
export const ANSWER_SHOWN_AFTER_TRY_XP = 20;
export const ANSWER_SHOWN_WITHOUT_TRY_XP = 10;

export type ResultBand = "tried" | "partly" | "good";

/** Bonus by difficulty and result band. Under 40% is "tried", 40 to 69% "partly", 70% or more "good". */
export const BONUS: Record<Difficulty, Record<ResultBand, number>> = {
  1: { tried: 0, partly: 3, good: 5 },
  2: { tried: 0, partly: 5, good: 10 },
  3: { tried: 0, partly: 13, good: 25 },
  4: { tried: 0, partly: 20, good: 40 },
};

export function resultBand(percent: number): ResultBand {
  if (percent >= 70) return "good";
  if (percent >= 40) return "partly";
  return "tried";
}

const count = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

export interface PracticeInput {
  difficulty: Difficulty;
  /** 0 to 100. Missing means no result: bonus 0. */
  result?: number;
  hints?: number;
  retries?: number;
  shown?: ShownMode;
  /** true for a set of questions: the help rules are already inside `result`. */
  isSet?: boolean;
}

/**
 * XP for one finished practice with a difficulty.
 * - Answer shown: 20 after a real try, 10 without one (no bonus either way).
 * - One task: one help (hint or extra try) halves the bonus (rounded down). Two or more: no bonus.
 * - A set: the bonus comes from the credited result only.
 */
export function practiceXp(input: PracticeInput): number {
  if (!input.isSet && input.shown === "without-try") return ANSWER_SHOWN_WITHOUT_TRY_XP;
  if (!input.isSet && input.shown === "after-try") return ANSWER_SHOWN_AFTER_TRY_XP;

  const band = resultBand(typeof input.result === "number" && Number.isFinite(input.result) ? input.result : 0);
  let bonus = BONUS[input.difficulty][band];
  if (!input.isSet) {
    const helps = count(input.hints) + count(input.retries);
    if (helps >= 2) bonus = 0;
    else if (helps === 1) bonus = Math.floor(bonus / 2);
  }
  return WORK_XP + bonus;
}

/** One question in a set, as its counted attempt ended. The caller passes the best try. */
export interface SetQuestion {
  solved: boolean;
  hints: number;
  retries: number;
  /** The answer was shown. Counts 0 whatever else happened. */
  shown: boolean;
}

/** Credit for one question: solved with no help 1, with one help 0.5, more help or answer shown 0. */
export function questionCredit(q: SetQuestion): number {
  if (!q.solved || q.shown) return 0;
  const helps = count(q.hints) + count(q.retries);
  if (helps === 0) return 1;
  if (helps === 1) return 0.5;
  return 0;
}

/** Turns a set into one credited percent, ready for `result`. An empty set is 0. */
export function scoreSet(questions: readonly SetQuestion[]): { percent: number; credit: number; count: number } {
  const credit = questions.reduce((sum, q) => sum + questionCredit(q), 0);
  const percent = questions.length === 0 ? 0 : Math.round((credit / questions.length) * 100);
  return { percent, credit, count: questions.length };
}

/** XP for one log entry. Only measured work with a difficulty uses the new table. */
export function entryXp(entry: Pick<ActivityEntry, "proof" | "difficulty" | "result" | "hints" | "retries" | "shown" | "total">): number {
  if (entry.proof !== "measured" || entry.difficulty === undefined) return PROOF_XP[entry.proof];
  return practiceXp({
    difficulty: entry.difficulty,
    result: entry.result,
    hints: entry.hints,
    retries: entry.retries,
    shown: entry.shown,
    isSet: entry.total !== undefined,
  });
}

export const isDifficulty = (value: unknown): value is Difficulty =>
  typeof value === "number" && (DIFFICULTIES as readonly number[]).includes(value);
