/**
 * Form options for the Socratic Challenger: how confident the learner is, and
 * which way the challenger pushes. Values are fixed.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";

export const confidenceLevelOptions: FieldOption[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "certain", label: "Certain" },
];

export const focusOptions: (FieldOption & { hint: string })[] = [
  {
    value: "challenge",
    label: "Challenge my belief",
    hint: "Tests whether the belief holds up and what would prove it wrong.",
  },
  {
    value: "both-sides",
    label: "Argue both sides",
    hint: "Builds the strongest case for each side before you decide.",
  },
  {
    value: "assumptions",
    label: "Expose my assumptions",
    hint: "Digs out the premises you rely on without saying them.",
  },
];
