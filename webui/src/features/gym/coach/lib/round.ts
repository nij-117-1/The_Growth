/**
 * A round: a fixed list of questions made up front, then checked one at a time. Pure.
 *  - train: one concept, hints allowed, the method is shown after a miss.
 *  - test: one concept, no hints, the method is shown at the end.
 *  - smart: mixed concepts, names hidden until the end, no hints.
 */
import { isRight, makeQuestion, type Concept, type Question } from "./concept";
import type { Result } from "./progress";

export type Mode = "train" | "test" | "smart";
export const ROUND_LENGTH: Record<Mode, number> = { train: 5, test: 5, smart: 10 };

export interface Answered {
  index: number;
  conceptId: string;
  level: number;
  typed: string;
  correct: boolean;
  ms: number | null;
  /** Hinted practice is measured but does not move the level. */
  counted: boolean;
}

export interface Round {
  id: string;
  mode: Mode;
  questions: Question[];
  index: number;
  typed: string;
  hinted: boolean;
  checked: boolean | null;
  answers: Answered[];
}

export interface Pick {
  concept: Concept;
  level: number;
}

/** Makes every question of a round now. The seed keeps the set stable if the page reloads. */
export function startRound(id: string, mode: Mode, picks: readonly Pick[], seed: number): Round | null {
  if (!picks.length) return null;
  const questions = picks.map((pick, i) => makeQuestion(pick.concept, pick.level, (seed + i * 7919) >>> 0));
  return { id, mode, questions, index: 0, typed: "", hinted: false, checked: null, answers: [] };
}

export const current = (round: Round): Question => round.questions[round.index];

export function typeAnswer(round: Round, typed: string): Round {
  return round.checked === null ? { ...round, typed } : round;
}

/** Shows the method before answering. Train mode only. */
export function showHint(round: Round): Round {
  return round.mode === "train" && round.checked === null ? { ...round, hinted: true } : round;
}

export function checkAnswer(round: Round, ms: number | null): Round {
  if (round.checked !== null) return round;
  const q = current(round);
  const correct = isRight(round.typed, q.answer);
  const answer: Answered = {
    index: round.index,
    conceptId: q.conceptId,
    level: q.level,
    typed: round.typed.trim(),
    correct,
    ms,
    counted: !(round.hinted && correct),
  };
  return { ...round, checked: correct, answers: [...round.answers, answer] };
}

/** The next question, or null when the round is over. */
export function nextQuestion(round: Round): Round | null {
  const index = round.index + 1;
  if (index >= round.questions.length) return null;
  return { ...round, index, typed: "", hinted: false, checked: null };
}

export const score = (round: Round) => ({ right: round.answers.filter((a) => a.correct).length, total: round.questions.length });

/** Every answer of the round, with `counted` saying whether it may move a level. */
export function roundResults(round: Round): (Result & { counted: boolean })[] {
  return round.answers.map(({ conceptId, level, correct, ms, counted }) => ({ conceptId, level, correct, ms, counted }));
}

export const missedQuestions = (round: Round) =>
  round.answers.filter((a) => !a.correct).map((a) => ({ question: round.questions[a.index], typed: a.typed }));
