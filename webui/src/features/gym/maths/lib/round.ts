/** One round of maths questions, from first question to last. Pure. */
import { createRng } from "../../think/lib/rng";
import type { MathsAnswer, MathsProgress } from "./progress";
import { isRight, makeQuestion, TOPICS, type MathsQuestion, type Topic } from "./topics";

export const ROUND = 6;
export type Mode = Topic | "placement" | "review";
export type Kind = { topic: Topic; level: number; repeat?: boolean };

export interface Missed {
  prompt: string;
  data?: string[];
  typed: string;
  answer: string;
  steps: string[];
}

export interface Round {
  id: string;
  mode: Mode;
  queue: Kind[];
  index: number;
  question: MathsQuestion;
  typed: string;
  checked: boolean | null;
  hinted: boolean;
  /** Answers that count towards levels and review. */
  answers: MathsAnswer[];
  /** Right or wrong for each question already checked, in queue order. */
  marks: boolean[];
  missed: Missed[];
}

/** A fraction question gets a fraction back, anything else a short number. */
export function formatAnswer({ answer, unit }: Pick<MathsQuestion, "answer" | "unit">): string {
  if (unit.startsWith("fraction")) {
    for (let d = 2; d <= 16; d++) {
      const n = Math.round(answer * d);
      if (Math.abs(n / d - answer) < 1e-9) return `${n}/${d}`;
    }
  }
  return String(Math.round(answer * 1000) / 1000);
}

const ask = (kind: Kind, seed: number) => makeQuestion(createRng(seed), kind.topic, kind.level);

export function startRound(id: string, mode: Mode, progress: MathsProgress, waiting: readonly Kind[], seed: number): Round | null {
  const queue: Kind[] =
    mode === "placement"
      ? TOPICS.map((topic) => ({ topic, level: 2 }))
      : mode === "review"
        ? waiting.slice(0, ROUND)
        : Array.from({ length: ROUND }, () => ({ topic: mode, level: progress.topics[mode].level }));
  if (!queue.length) return null;
  return { id, mode, queue, index: 0, question: ask(queue[0], seed), typed: "", checked: null, hinted: false, answers: [], marks: [], missed: [] };
}

export function checkRound(round: Round): Round {
  if (round.checked !== null) return round;
  const correct = isRight(round.typed, round.question.answer);
  const item = round.queue[round.index];
  // A similar one follows a miss, once. It is practice, so it is not counted again.
  const queue =
    !correct && !item.repeat && round.mode !== "placement"
      ? [...round.queue.slice(0, round.index + 1), { ...item, repeat: true }, ...round.queue.slice(round.index + 1)]
      : round.queue;
  // A right answer after a hint is practice too: it does not move a level.
  const counts = !item.repeat && !(correct && round.hinted);
  const { prompt, data, steps } = round.question;
  return {
    ...round,
    queue,
    checked: correct,
    marks: [...round.marks, correct],
    answers: counts ? [...round.answers, { topic: item.topic, level: item.level, correct }] : round.answers,
    // The similar one is not listed again: the first miss already shows the method.
    missed: correct || item.repeat ? round.missed : [...round.missed, { prompt, data, steps, typed: round.typed, answer: formatAnswer(round.question) }],
  };
}

/** The following question, or null when the round is over. */
export function nextQuestion(round: Round, seed: number): Round | null {
  const index = round.index + 1;
  if (index >= round.queue.length) return null;
  return { ...round, index, question: ask(round.queue[index], seed), typed: "", checked: null, hinted: false };
}

/** Reads a round kept in the browser. Null when it is missing or does not look like one. */
export function readRound(text: string | null): Round | null {
  try {
    const r = JSON.parse(text ?? "null") as Round | null;
    if (!r || typeof r.id !== "string" || typeof r.typed !== "string") return null;
    if (r.mode !== "placement" && r.mode !== "review" && !TOPICS.includes(r.mode)) return null;
    if (![r.queue, r.answers, r.marks, r.missed, r.question?.steps].every(Array.isArray)) return null;
    return r.queue[r.index] && TOPICS.includes(r.question.topic) ? r : null;
  } catch {
    return null;
  }
}
