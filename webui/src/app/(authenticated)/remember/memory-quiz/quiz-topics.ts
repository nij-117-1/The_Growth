// src/app/(authenticated)/remember/memory-quiz/quiz-topics.ts
/**
 * Topic summary for the quiz's topic chooser: how many questions each topic holds and how many
 * are due at one point in time. Pure (no I/O), so the server page computes it on the same clock
 * as the bank (`asOf`) and the test runs in plain Node.
 */
import { isDue } from "@/features/learning/memory-questions/lib/review";
import type { MemoryQuestion } from "@/features/learning/memory-questions/types";

export interface TopicCount {
  /** The topic (question label) exactly as stored. The quiz filters on this value. */
  name: string;
  total: number;
  due: number;
}

export interface TopicSummary {
  /** Every question in the bank, including ones with no topic name. */
  total: number;
  due: number;
  /** Named topics only, busiest first (most due, then by name). */
  topics: TopicCount[];
}

type Reviewable = Pick<MemoryQuestion, "label" | "dueAt">;

export function summariseTopics(questions: readonly Reviewable[], asOf: number): TopicSummary {
  const now = new Date(asOf);
  const byName = new Map<string, TopicCount>();
  let due = 0;

  for (const question of questions) {
    const questionDue = isDue(question, now);
    if (questionDue) due += 1;

    // Keyed by the stored label, untrimmed, because the quiz filters on that exact value.
    const name = question.label;
    if (!name.trim()) continue;
    const entry = byName.get(name) ?? { name, total: 0, due: 0 };
    entry.total += 1;
    if (questionDue) entry.due += 1;
    byName.set(name, entry);
  }

  const topics = [...byName.values()].sort((a, b) => b.due - a.due || a.name.localeCompare(b.name));
  return { total: questions.length, due, topics };
}
