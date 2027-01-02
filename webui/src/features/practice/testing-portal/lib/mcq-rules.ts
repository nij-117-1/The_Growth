/**
 * Rules for one MCQ set, as the server keeps it (docs/GAME_RULES.md: Practice mode and Test mode).
 * Pure and client-safe. The server keeps the answer key; the browser only ever gets the public view.
 *
 * Practice: each answer is checked at once, and the right answer is shown. A wrong answer can be
 * tried again, and each try again counts as help. The score uses the first answer to each question.
 * Test: one try. Answers can be changed until the test is sent or time is up. The server keeps the
 * clock, and nothing is shown until the end.
 */
import type { Confidence } from "./quiz-progress";
import type { McqItem } from "../types";

export const MCQ_MODES = ["practice", "test"] as const;
export type McqMode = (typeof MCQ_MODES)[number];

export const OPTION_KEYS = ["A", "B", "C", "D"] as const;
export type OptionKey = (typeof OPTION_KEYS)[number];

export const CONFIDENCE_VALUES: readonly Confidence[] = ["guess", "fair", "sure"];

/** The form's difficulty words. Anything else (a custom word) counts as intermediate. */
export const SECONDS_PER_QUESTION: Record<string, number> = { beginner: 45, intermediate: 60, advanced: 90, expert: 120 };
/** The XP rules' difficulty (1 Easy to 4 Expert). Anything else counts as Normal (2). */
export const DIFFICULTY_POINTS: Record<string, 1 | 2 | 3 | 4> = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };

export interface AnswerState {
  /** The option the person chose now. Cleared by "Try again" in practice. */
  selected?: string;
  /** The first option chosen for this question. Practice scores this one. */
  firstSelected?: string;
  confidence?: Confidence;
  /** Practice only: how many times a wrong answer was tried again. */
  retries: number;
}

export interface SetOutcome {
  /** Correct answers: first answers in practice, final answers in test. */
  right: number;
  total: number;
  /** Practice: the number of tries again. Test is always 0. */
  help: number;
  timedOut: boolean;
}

export interface McqSetRecord {
  id: string;
  createdAt: string;
  topic: string;
  difficulty: string;
  mode: McqMode;
  contextSetting: string;
  /** Test only: when time is up. Null in practice. */
  deadline: string | null;
  /** Includes the answer key. Never sent to the browser while the set is open. */
  questions: McqItem[];
  /** By question index, as a string, because JSON keys are strings. */
  answers: Record<string, AnswerState>;
  status: "open" | "submitted";
  outcome: SetOutcome | null;
}

/** The place a set is kept in. Null skillId means General. */
export interface SetPlace {
  skillId: string | null;
  subskillId: string | null;
}

/** What the browser is allowed to hold about a set. `where` is the place it was made in, so later changes go there too. */
export interface McqSetView {
  setId: string;
  mode: McqMode;
  deadline: string | null;
  questions: McqItem[];
  where: SetPlace;
}

export function deadlineFor(startedAt: string, difficulty: string, count: number): string {
  const seconds = (SECONDS_PER_QUESTION[difficulty] ?? SECONDS_PER_QUESTION.intermediate) * count;
  return new Date(Date.parse(startedAt) + seconds * 1000).toISOString();
}

export function isTimeUp(record: Pick<McqSetRecord, "mode" | "deadline">, nowMs: number): boolean {
  return record.mode === "test" && record.deadline !== null && nowMs > Date.parse(record.deadline);
}

/** The questions with the answer key and explanations blanked. */
export function publicQuestions(questions: readonly McqItem[]): McqItem[] {
  return questions.map((question) => ({ ...question, correct_answer: "", explanation: "" }));
}

export function viewOf(record: McqSetRecord, where: SetPlace): McqSetView {
  return { setId: record.id, mode: record.mode, deadline: record.deadline, questions: publicQuestions(record.questions), where };
}

/** Grades a set. Unanswered questions count as wrong. */
export function gradeSet(record: McqSetRecord, timedOut: boolean): SetOutcome {
  let right = 0;
  let help = 0;
  record.questions.forEach((question, index) => {
    const answer = record.answers[String(index)];
    const chosen = record.mode === "test" ? answer?.selected : answer?.firstSelected;
    if (chosen !== undefined && chosen === question.correct_answer) right += 1;
    if (record.mode === "practice") help += answer?.retries ?? 0;
  });
  return { right, total: record.questions.length, help, timedOut };
}

/** The right answer and the reason, for one question that may now be shown. */
export function revealOf(question: McqItem): { correct_answer: string; explanation: string } {
  return { correct_answer: question.correct_answer, explanation: question.explanation };
}
