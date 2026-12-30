// src/features/learning/topic-suggestions/options.ts
/** Level presets, input limits, starting values, and storage keys for Topic Suggestions. */
import type { TopicFormValues, TopicLevel } from "./types";

export const TOPIC_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const satisfies readonly TopicLevel[];

export const TOPIC_LIMITS = {
  broaderTopic: 200,
  specificInterest: 200,
  learnedBefore: 2000,
  customUserInput: 1000,
  /** The reason text on a saved topic (edited from the list). */
  reason: 500,
} as const;

export const HISTORY_LIMIT = 2000;

/** One-tap starting points for the first field. They only fill the field; nothing is sent until Suggest. */
export const EXAMPLE_SUBJECTS = ["Cybersecurity", "Public speaking", "Statistics", "Personal finance"] as const;

export const TOPIC_FORM_DEFAULTS: TopicFormValues = {
  broaderTopic: "",
  specificInterest: "",
  learnedBefore: "",
  customUserInput: "",
  topicLevel: "Intermediate",
};

/** Storage namespace for the per-user saved topic list (see user-data-store). */
export const TOPIC_LIST_NAMESPACE = "topic-suggestions-list";

/** Browser draft key for the suggest form and its last batch (UI cache only). */
export const TOPIC_DRAFT_KEY = "learning.topic-suggestions-generator.v1";
