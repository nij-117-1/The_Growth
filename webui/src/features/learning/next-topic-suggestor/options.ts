// src/features/learning/next-topic-suggestor/options.ts
/** Level presets, input limits, and the browser draft key for the Next Topic Suggestor. */
import type { TopicLevel } from "./types";

export const TOPIC_LEVELS: readonly TopicLevel[] = ["Beginner", "Intermediate", "Advanced"];

export const LIMITS = {
  broaderTopic: 200,
  specificInterest: 200,
  learnedBefore: 2000,
  previousSuggestions: 2000,
  customUserInput: 1000,
} as const;

export function isTopicLevel(value: unknown): value is TopicLevel {
  return value === "Beginner" || value === "Intermediate" || value === "Advanced";
}

/** Browser draft key for the form and last result (UI cache only). */
export const NEXT_TOPIC_DRAFT_KEY = "learning.next-topic-suggestor.v1";
