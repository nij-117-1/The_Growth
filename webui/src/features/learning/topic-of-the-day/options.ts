// src/features/learning/topic-of-the-day/options.ts
/** Level presets (the learner can also type their own), input limits, and starting values. */
import type { TopicOfTheDayFormValues } from "./types";

export const LEVEL_PRESETS = ["Beginner", "Intermediate", "Advanced", "Professional", "Expert"] as const;

export const TOPIC_OF_THE_DAY_LIMITS = {
  broadTopic: 100,
  focus: 200,
  level: 100,
  context: 500,
  customInstructions: 1000,
} as const;

export const TOPIC_OF_THE_DAY_DEFAULTS: TopicOfTheDayFormValues = {
  focus: "",
  level: "Beginner",
  context: "",
  customInstructions: "",
};

/** Storage namespace for the per-user topic library (see user-data-store). */
export const TOPIC_LIBRARY_NAMESPACE = "topic-of-the-day-library";

/** Browser draft key for the new-topic form (UI cache only). */
export const TOPIC_OF_THE_DAY_FORM_KEY = "learning.topic-of-the-day.form.v2";
