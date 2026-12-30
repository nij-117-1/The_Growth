// src/features/learning/memory-questions/lib/topics.ts
/**
 * Pure summaries for the question bank: one row per topic, and the recall line shown
 * for a question. No I/O, so it can be unit tested in plain Node.
 */
import type { MemoryQuestion } from "../types";

/** A question in box 3 or higher has a review gap of a week or more, so the learner knows it well. */
export const WELL_KNOWN_BOX = 3;

export interface TopicSummary {
  label: string;
  total: number;
  due: number;
  wellKnown: number;
  asked: number;
}

type Reviewable = Pick<MemoryQuestion, "label" | "dueAt" | "box" | "timesAsked">;

/**
 * One summary per topic. Topics with more questions due come first, then A to Z, so the
 * topic that needs the learner's attention is at the top.
 */
export function summarizeTopics(items: readonly Reviewable[], asOf: number): TopicSummary[] {
  const byLabel = new Map<string, TopicSummary>();
  for (const item of items) {
    const row = byLabel.get(item.label) ?? { label: item.label, total: 0, due: 0, wellKnown: 0, asked: 0 };
    row.total += 1;
    if (Date.parse(item.dueAt) <= asOf) row.due += 1;
    if (item.box >= WELL_KNOWN_BOX) row.wellKnown += 1;
    if (item.timesAsked > 0) row.asked += 1;
    byLabel.set(item.label, row);
  }
  return [...byLabel.values()].sort((a, b) => b.due - a.due || a.label.localeCompare(b.label));
}

/** "Recalled 2 of 3 times", or "Not quizzed yet" when the question has never been asked. */
export function recallLabel(item: Pick<MemoryQuestion, "timesAsked" | "timesCorrect">): string {
  if (item.timesAsked === 0) return "Not quizzed yet";
  return `Recalled ${item.timesCorrect} of ${item.timesAsked} ${item.timesAsked === 1 ? "time" : "times"}`;
}

/** Share of a topic's questions that are well known, from 0 to 100. An empty topic is 0. */
export function wellKnownPercent(summary: Pick<TopicSummary, "total" | "wellKnown">): number {
  if (summary.total === 0) return 0;
  return Math.round((summary.wellKnown / summary.total) * 100);
}
