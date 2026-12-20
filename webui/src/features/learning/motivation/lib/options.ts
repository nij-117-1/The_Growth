// src/features/learning/motivation/lib/options.ts
/**
 * Label/value option sets for the Motivation form fields. Each dropdown starts on Random, and
 * the server picks one preset when Random is chosen.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { presetOptions, withRandom } from "@/lib/random-choice";

export const quoteTypeOptions: FieldOption[] = withRandom([
  { value: "stoic", label: "Stoic" },
  { value: "modern", label: "Modern" },
  { value: "poetic", label: "Poetic" },
  { value: "tough-love", label: "Tough Love" },
]);

export const seedTopicOptions: FieldOption[] = withRandom(
  presetOptions([
    "Resilience",
    "Patience",
    "Courage",
    "Focus",
    "Discipline",
    "Gratitude",
    "Self-compassion",
    "Curiosity",
    "Consistency",
    "Humility",
  ]),
);

export const moodOptions: FieldOption[] = presetOptions([
  "Anxious about work",
  "Stuck and unmotivated",
  "Overwhelmed",
  "Tired but determined",
  "Bored",
  "Excited and motivated",
  "Doubting myself",
]);
