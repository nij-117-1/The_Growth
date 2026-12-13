// src/features/learning/next-topic-suggestor/lib/normalize.ts
/** Turns raw model output and stored drafts into typed values. Empty entries are dropped. */
import type { NextTopicResult, TopicRecommendation } from "../types";

export function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function listOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function textOf(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toRecommendation(raw: unknown): TopicRecommendation {
  const item = asRecord(raw);
  return { topicName: textOf(item.topicName), reason: textOf(item.reason), kept: item.kept === true };
}

export function normalizeRecommendations(raw: unknown): NextTopicResult {
  const record = asRecord(raw);
  return {
    recommendations: listOf(record.recommendations)
      .map(toRecommendation)
      .filter((item) => item.topicName !== ""),
  };
}
