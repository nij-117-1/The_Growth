// src/features/learning/subtopic-lister/options.ts
/** Level presets, input limits, and the browser draft key for the Subtopic Lister. */
import type { SubtopicFormValues, SubtopicLevel } from "./types";

export const TOPIC_MAX = 200;
export const INSTRUCTIONS_MAX = 500;

export const SUBTOPIC_LEVELS: readonly { value: SubtopicLevel; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export const DEFAULT_SUBTOPIC_FORM: SubtopicFormValues = {
  topic: "",
  level: "beginner",
  instructions: "",
};

export function isSubtopicLevel(value: unknown): value is SubtopicLevel {
  return value === "beginner" || value === "intermediate" || value === "advanced";
}

/** Browser draft key for the form and last result (UI cache only). */
export const SUBTOPIC_DRAFT_KEY = "learning.subtopic-lister.v1";
