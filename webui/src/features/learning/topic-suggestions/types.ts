// src/features/learning/topic-suggestions/types.ts

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export type TopicLevel = "Beginner" | "Intermediate" | "Advanced";

export interface TopicFormValues {
  broaderTopic: string;
  specificInterest: string;
  learnedBefore: string;
  customUserInput: string;
  topicLevel: TopicLevel;
}

export interface TopicRecommendation {
  topicName: string;
  reason: string;
}

/** A suggested topic on the review page. Kept topics are saved to the list when the user keeps them. */
export interface TopicCandidate extends TopicRecommendation {
  kept: boolean;
}

/** A topic on the saved list. Ticks and ids belong to the list, not to the AI. */
export interface SavedTopic extends TopicRecommendation {
  id: string;
  done: boolean;
  addedAt: string;
  /** The master subject the topic was saved under. Missing on records saved before master subjects. */
  masterSubjectId?: string;
}

export interface TopicContext {
  now: string;
  newId: () => string;
}

export interface AppendTopicsResult {
  topics: SavedTopic[];
  added: number;
  skipped: number;
}
