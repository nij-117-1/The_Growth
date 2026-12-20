// src/features/practice/puzzle/lib/options.ts
/**
 * Form options for the Puzzle Generator. "Random" lets the server choose a preset;
 * "Other / Custom" (added by CustomSelectField) lets the user type their own value.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "../types";

export const puzzleTypeOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "riddle", label: "Riddle" },
  { value: "logic grid", label: "Logic Grid" },
  { value: "sequence", label: "Sequence" },
  { value: "wordplay", label: "Wordplay" },
  { value: "cipher", label: "Cipher" },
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
