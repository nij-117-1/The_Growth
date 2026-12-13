// src/features/learning/next-topic-suggestor/types.ts

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export type TopicLevel = "Beginner" | "Intermediate" | "Advanced";

export interface NextTopicFormValues {
  broaderTopic: string;
  specificInterest: string;
  learnedBefore: string;
  previousSuggestions: string;
  customUserInput: string;
  topicLevel: TopicLevel;
}

export interface TopicRecommendation {
  topicName: string;
  reason: string;
  kept: boolean;
}

export interface NextTopicResult {
  recommendations: TopicRecommendation[];
}
