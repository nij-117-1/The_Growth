// src/features/practice/foresight-trainer/lib/options.ts
/**
 * Form options for the Foresight Trainer. "Random" lets the model choose. Role, skill and setting
 * also take "Other / Custom" text (added by CustomSelectField).
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "../types";

export const roleOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "team lead", label: "Team lead" },
  { value: "founder", label: "Founder" },
  { value: "product manager", label: "Product manager" },
  { value: "engineering manager", label: "Engineering manager" },
  { value: "head of sales", label: "Head of sales" },
  { value: "consultant", label: "Consultant" },
  { value: "public sector manager", label: "Public sector manager" },
  { value: "nonprofit director", label: "Nonprofit director" },
  { value: "school principal", label: "School principal" },
  { value: "clinical lead", label: "Clinical lead" },
];

export const themeOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "strategic negotiation", label: "Strategic negotiation" },
  { value: "crisis leadership", label: "Crisis leadership" },
  { value: "long-term planning", label: "Long-term planning" },
  { value: "risk management", label: "Risk management" },
  { value: "stakeholder management", label: "Stakeholder management" },
  { value: "resource allocation", label: "Resource allocation" },
  { value: "ethical trade-offs", label: "Ethical trade-offs" },
  { value: "competitive strategy", label: "Competitive strategy" },
  { value: "innovation under constraint", label: "Innovation under constraint" },
];

export const settingOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "early-stage startup", label: "Early-stage startup" },
  { value: "large corporation", label: "Large corporation" },
  { value: "government agency", label: "Government agency" },
  { value: "hospital", label: "Hospital" },
  { value: "university", label: "University" },
  { value: "nonprofit", label: "Nonprofit" },
  { value: "film production", label: "Film production" },
  { value: "sports team", label: "Sports team" },
  { value: "hospitality group", label: "Hospitality group" },
];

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

export const sceneCountOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random (3 to 6)" },
  { value: "3", label: "3 scenes" },
  { value: "5", label: "5 scenes" },
  { value: "7", label: "7 scenes" },
  { value: "10", label: "10 scenes" },
];

/** One-line explanations under the fixed-level fields, so the user knows what they are choosing. */
export const difficultyHelp: Record<string, string> = {
  random: "The model picks a level that fits the scenario.",
  beginner: "Clear trade-offs and early signals about what matters.",
  intermediate: "Competing goals, and some consequences you cannot see at first.",
  advanced: "Ambiguous trade-offs, hidden variables, and second-order effects.",
};

export const stakesHelp: Record<string, string> = {
  random: "The model picks stakes that fit the scenario.",
  low: "A setback is recoverable, and mistakes cost little.",
  medium: "A poor call costs money, trust, or time that is hard to get back.",
  high: "A poor call can harm people or the whole venture.",
};
