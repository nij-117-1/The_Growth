// src/features/practice/joke-coach/lib/options.ts
/**
 * Form options for the Joke Coach. "random" lets the model choose. The CustomSelectField used
 * by these forms adds an "Other / Custom" entry that takes free text.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";

export const jokeTopicOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "programming", label: "Programming" },
  { value: "cats", label: "Cats" },
  { value: "coffee", label: "Coffee" },
  { value: "work life", label: "Work life" },
  { value: "relationships", label: "Relationships" },
  { value: "travel", label: "Travel" },
  { value: "food", label: "Food" },
  { value: "school", label: "School" },
  { value: "sports", label: "Sports" },
  { value: "weather", label: "Weather" },
];

export const jokeStyleOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "dad-joke", label: "Dad joke" },
  { value: "pun", label: "Pun" },
  { value: "one-liner", label: "One-liner" },
  { value: "story", label: "Story" },
  { value: "observational", label: "Observational" },
];

export const audienceOptions: FieldOption[] = [
  { value: "random", label: "Anyone" },
  { value: "general", label: "General" },
  { value: "tech workers", label: "Tech workers" },
  { value: "family", label: "Family" },
  { value: "kids", label: "Kids" },
  { value: "college students", label: "College students" },
  { value: "corporate team", label: "Corporate team" },
  { value: "parents", label: "Parents" },
  { value: "seniors", label: "Seniors" },
  { value: "comedy fans", label: "Comedy fans" },
];

export const improvementGoalOptions: FieldOption[] = [
  { value: "random", label: "Coach decides" },
  { value: "funnier", label: "Funnier" },
  { value: "cleaner", label: "Cleaner" },
  { value: "shorter", label: "Shorter" },
  { value: "more-clever", label: "More clever" },
  { value: "better-timing", label: "Better timing" },
];

export const skillLevelOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export const practiceFocusOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "writing", label: "Writing" },
  { value: "delivery", label: "Delivery" },
  { value: "timing", label: "Timing" },
  { value: "crowd-work", label: "Crowd work" },
  { value: "stage-presence", label: "Stage presence" },
  { value: "all", label: "Everything" },
];

export const venueTypeOptions: FieldOption[] = [
  { value: "random", label: "Anywhere" },
  { value: "comedy-club", label: "Comedy club" },
  { value: "open-mic", label: "Open mic" },
  { value: "corporate-event", label: "Corporate event" },
  { value: "family-gathering", label: "Family gathering" },
  { value: "college-show", label: "College show" },
];
