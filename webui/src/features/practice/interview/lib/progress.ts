// src/features/practice/interview/lib/progress.ts
/**
 * Performance profile computed from the session history. This replaces the model call that used to
 * merge each review. The averages, strong and weak areas, and trend are arithmetic over the scores
 * already on the device, so no model is needed. The shape matches what the progress stage and the
 * report read.
 */
import type { PerformanceTrend, SessionHistoryEntry } from "../types";

const STRONG_AT = 7;
const WEAK_BELOW = 5;
const TREND_MARGIN = 0.5;
const TREND_WINDOW = 3;

/** Answers needed before a trend means anything. Below this the UI shows "not enough data". */
export const TREND_MIN_ANSWERS = TREND_WINDOW * 2;

export interface ComputedProgress {
  updated_profile: Record<string, unknown>;
  performance_trend: PerformanceTrend;
}

/** Rounds to one decimal place, the precision the scores are shown with. */
function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Average score for each key, where key picks the group (topic or question type). */
function averagesBy(
  history: SessionHistoryEntry[],
  key: (entry: SessionHistoryEntry) => string,
): Record<string, number> {
  const totals = new Map<string, { sum: number; count: number }>();
  for (const entry of history) {
    const name = key(entry).trim();
    if (!name) continue;
    const bucket = totals.get(name) ?? { sum: 0, count: 0 };
    bucket.sum += entry.review.overall_score;
    bucket.count += 1;
    totals.set(name, bucket);
  }
  return Object.fromEntries([...totals].map(([name, { sum, count }]) => [name, round1(sum / count)]));
}

function mean(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

/** Compares the last few answers with the ones before them. Needs enough answers to compare. */
function trendOf(scores: number[]): PerformanceTrend {
  if (scores.length < TREND_WINDOW * 2) return "stable";
  const recent = mean(scores.slice(-TREND_WINDOW));
  const earlier = mean(scores.slice(-TREND_WINDOW * 2, -TREND_WINDOW));
  const change = recent - earlier;
  if (change >= TREND_MARGIN) return "improving";
  if (change <= -TREND_MARGIN) return "declining";
  return "stable";
}

function confidenceOf(answered: number, overall: number): string {
  if (answered < 3) return "not enough data";
  if (overall >= STRONG_AT) return "high";
  if (overall >= WEAK_BELOW) return "medium";
  return "low";
}

export function computeProgress(history: SessionHistoryEntry[]): ComputedProgress {
  const scores = history.map((entry) => entry.review.overall_score);
  const overall = round1(mean(scores));
  const topicScores = averagesBy(history, (entry) => entry.topic);
  const typeScores = averagesBy(history, (entry) => entry.question_type);

  const strong = Object.keys(topicScores).filter((topic) => topicScores[topic] >= STRONG_AT);
  const weak = Object.keys(topicScores).filter((topic) => topicScores[topic] < WEAK_BELOW);

  return {
    performance_trend: trendOf(scores),
    updated_profile: {
      overall_score: overall,
      questions_answered: history.length,
      weak_areas: weak,
      strong_areas: strong,
      topics_covered: Object.keys(topicScores),
      topic_scores: topicScores,
      type_scores: typeScores,
      // Weakest topics first: those are the ones the next questions should revisit.
      recommended_next_topics: [...weak].sort((a, b) => topicScores[a] - topicScores[b]),
      confidence_level: confidenceOf(history.length, overall),
    },
  };
}
