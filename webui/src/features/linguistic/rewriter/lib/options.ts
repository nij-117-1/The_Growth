// src/features/linguistic/rewriter/lib/options.ts
/**
 * Form option lists for the Rewriter tool.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { presetOptions } from "@/lib/random-choice";

export const transformationGoalOptions: FieldOption[] = [
  { value: "paraphrase", label: "Paraphrase" },
  { value: "shorten", label: "Shorten" },
  { value: "expand", label: "Expand" },
  { value: "simplify", label: "Simplify" },
];

export const toneOptions: FieldOption[] = presetOptions([
  "professional",
  "friendly",
  "witty",
  "formal",
  "casual",
  "persuasive",
  "empathetic",
]);

export const audienceOptions: FieldOption[] = presetOptions([
  "general readers",
  "software engineers",
  "investors",
  "customers",
  "students",
  "executives",
  "children",
]);
