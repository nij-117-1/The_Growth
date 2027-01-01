/**
 * Grades one finished MCQ set. Pure: no I/O. The answer key comes from the server's stored set,
 * never from the browser. Help rules: docs/leveling/GAME_RULES.md, "XP" and "Subskills".
 */
import { scoreSet, type SetQuestion } from "../../../activity-log/lib/practice-xp";
import type { Mode } from "../../subskills/lib/stage";

export interface AnswerKey {
  correct_answer: string;
}

/** What the person did with one question, as the browser saw it when the set ended. */
export interface GivenAnswer {
  /** The final option picked. Missing when left unanswered. */
  selected?: string;
  /** Wrong picks that were retried. Each one is a retry. */
  wrongTries: number;
  /** The hint was opened. Practice only. */
  hintUsed: boolean;
  /** The answer was shown. Counts 0 for the set. */
  shown: boolean;
}

export interface SetGrade {
  percent: number;
  count: number;
  /** Credit points out of count, for example 1.5 of 3. */
  credit: number;
  /** Any help was used anywhere in the set. Such a result never moves a stage up. */
  helped: boolean;
  rightCount: number;
}

export function toSetQuestion(key: AnswerKey, answer: GivenAnswer, mode: Mode): SetQuestion {
  // A test has one try and no help: the only counted result is the final pick.
  const practice = mode === "practice";
  return {
    solved: answer.selected !== undefined && answer.selected === key.correct_answer,
    hints: practice && answer.hintUsed ? 1 : 0,
    retries: practice ? answer.wrongTries : 0,
    shown: practice && answer.shown,
  };
}

/** A missing answer (time ran out, or it was skipped) counts as wrong. */
export function gradeSet(keys: readonly AnswerKey[], answers: readonly GivenAnswer[], mode: Mode): SetGrade {
  const questions = keys.map((key, i) => toSetQuestion(key, answers[i] ?? { wrongTries: 0, hintUsed: false, shown: false }, mode));
  const { percent, credit, count } = scoreSet(questions);
  return {
    percent,
    count,
    credit,
    helped: questions.some((q) => q.hints > 0 || q.retries > 0 || q.shown),
    rightCount: questions.filter((q) => q.solved).length,
  };
}

/**
 * In practice a question is done when it is right or its answer was shown. A wrong pick that is
 * neither retried nor shown is still open.
 */
export function isResolved(key: AnswerKey, answer: GivenAnswer | undefined): boolean {
  if (!answer) return false;
  return answer.shown || answer.selected === key.correct_answer;
}
