// src/features/practice/riddle/lib/options.ts
/**
 * Form options for the Riddle Generator. "Random" lets the server choose a preset;
 * "Other / Custom" (added by CustomSelectField) lets the user type their own value.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "../types";

export const riddleTypeOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "classic riddle", label: "Classic Riddle" },
  { value: "wordplay", label: "Wordplay" },
  { value: "logic riddle", label: "Logic Riddle" },
  { value: "lateral riddle", label: "Lateral Riddle" },
  { value: "cryptic clue", label: "Cryptic Clue" },
];

export const cognitiveDomainOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "verbal", label: "Verbal" },
  { value: "mathematical", label: "Mathematical" },
  { value: "spatial", label: "Spatial" },
  { value: "lateral", label: "Lateral" },
];

export const difficultyLevelOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "novice", label: "Novice" },
  { value: "intermediate", label: "Intermediate" },
  { value: "expert", label: "Expert" },
  { value: "genius", label: "Genius" },
];
