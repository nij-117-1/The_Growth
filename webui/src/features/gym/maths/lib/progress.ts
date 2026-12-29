/** Level per topic and missed kinds to bring back. Pure. */
import { applyAnswer } from "../../../learning/memory-questions/lib/review";
import { MATHS_LEVELS, TOPICS, type Topic } from "./topics";

export interface MathsProgress {
  topics: Record<Topic, { level: number; streak: number; answered: number }>;
  /** "topic:level" of missed kinds, on the spaced review schedule. */
  review: Record<string, { box: number; dueAt: string }>;
  placed: boolean;
}

export interface MathsAnswer {
  topic: Topic;
  level: number;
  correct: boolean;
}

const clamp = (n: unknown, min: number, max: number) => (typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.floor(n))) : min);
export const reviewId = (topic: Topic, level: number) => `${topic}:${level}`;

export function normalizeMaths(value: unknown): MathsProgress {
  const raw = (value && typeof value === "object" ? value : {}) as Partial<MathsProgress>;
  const topics = Object.fromEntries(
    TOPICS.map((topic) => {
      const t = raw.topics?.[topic];
      return [topic, { level: clamp(t?.level, 1, MATHS_LEVELS), streak: clamp(t?.streak, 0, 1), answered: clamp(t?.answered, 0, 1e9) }];
    }),
  ) as MathsProgress["topics"];
  const review: MathsProgress["review"] = {};
  for (const [id, item] of Object.entries(raw.review ?? {})) {
    const [topic, level] = id.split(":");
    // Keep only keys that are exactly what reviewId() writes, so "addsub:1.5" or "addsub: 2" are dropped.
    const n = Number(level);
    if (!TOPICS.includes(topic as Topic) || !Number.isInteger(n) || n < 1 || n > MATHS_LEVELS || reviewId(topic as Topic, n) !== id) continue;
    if (item && typeof item.dueAt === "string") review[id] = { box: clamp(item.box, 0, 5), dueAt: item.dueAt };
  }
  return { topics, review, placed: raw.placed === true };
}

export function applyMaths(progress: MathsProgress, answers: readonly MathsAnswer[], now: Date, placement: boolean): MathsProgress {
  const next = normalizeMaths(progress);
  for (const { topic, level, correct } of answers) {
    const old = next.topics[topic];
    if (placement) {
      // One question only: a right answer starts at level 2, a miss at level 1.
      next.topics[topic] = { level: correct ? level : 1, streak: 0, answered: old.answered + 1 };
    } else {
      const up = correct && old.streak >= 1;
      next.topics[topic] = { level: clamp(old.level + (up ? 1 : correct ? 0 : -1), 1, MATHS_LEVELS), streak: correct && !up ? 1 : 0, answered: old.answered + 1 };
    }
    const id = reviewId(topic, level);
    const due = next.review[id];
    // A right answer only moves an item that is due now; an early right answer leaves its schedule alone.
    if (!correct || (due && Date.parse(due.dueAt) <= now.getTime())) {
      const state = applyAnswer({ box: due?.box ?? 0, dueAt: due?.dueAt ?? now.toISOString(), timesAsked: 0, timesCorrect: 0, lastAskedAt: null }, correct, now);
      if (correct && state.box >= 5) delete next.review[id];
      else next.review[id] = { box: state.box, dueAt: state.dueAt };
    }
  }
  if (placement) next.placed = true;
  return next;
}

export const dueKinds = (progress: MathsProgress, now: Date) =>
  Object.entries(progress.review)
    .filter(([, item]) => Date.parse(item.dueAt) <= now.getTime())
    .map(([id]) => ({ topic: id.split(":")[0] as Topic, level: Number(id.split(":")[1]) }));

/** The first topic that looks new or shaky, in teaching order. */
export const suggestedTopic = (progress: MathsProgress): Topic =>
  TOPICS.find((topic) => progress.topics[topic].level === 1) ?? TOPICS.find((topic) => progress.topics[topic].level < MATHS_LEVELS) ?? TOPICS[0];
