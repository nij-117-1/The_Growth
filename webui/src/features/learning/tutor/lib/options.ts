// src/features/learning/tutor/lib/options.ts
/**
 * Form option lists for the Adaptive Tutor tool. Learning style presets are
 * derived from the canonical list in the types module so they never drift.
 */
import { learningStyles } from "../types";
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { withRandom } from "@/lib/random-choice";

const TITLE_CASE = (value: string) =>
  value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

export const learningStyleOptions: FieldOption[] = withRandom(
  learningStyles.map((value) => ({ value, label: TITLE_CASE(value) })),
);

/** Starter questions for the empty state. Tapping one only fills the question box; nothing is sent. */
export const EXAMPLE_QUESTIONS = [
  "Why does water boil at 100°C?",
  "Why does ice float on water?",
  "What is inflation?",
] as const;
