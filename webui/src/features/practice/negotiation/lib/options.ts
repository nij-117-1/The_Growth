// src/features/practice/negotiation/lib/options.ts
/**
 * Form options for Negotiation Practice. "Random" lets the model choose; the custom fields add an
 * "Other / Custom" entry (via CustomSelectField) that takes free text.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "../types";

export const difficultyOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export const stakesOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export const domainOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "salary", label: "Salary and pay" },
  { value: "real estate", label: "Real estate or lease" },
  { value: "business deal", label: "Business deal" },
  { value: "vendor contract", label: "Vendor contract" },
  { value: "partnership terms", label: "Partnership terms" },
  { value: "project scope and deadline", label: "Project scope and deadline" },
  { value: "freelance rate", label: "Freelance rate" },
  { value: "team resources", label: "Team resources" },
  { value: "home and chores", label: "Home and chores" },
  { value: "family plans and rules", label: "Family plans and rules" },
  { value: "friends and shared plans", label: "Friends and shared plans" },
  { value: "diplomatic", label: "Diplomatic or policy" },
];

export const opponentStyleOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "collaborative", label: "Collaborative" },
  { value: "tough", label: "Tough and hard-nosed" },
  { value: "emotional", label: "Emotional" },
  { value: "analytical", label: "Analytical and data-driven" },
  { value: "evasive", label: "Evasive" },
  { value: "impatient", label: "Impatient" },
];
