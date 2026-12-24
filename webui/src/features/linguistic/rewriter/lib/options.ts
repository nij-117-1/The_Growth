// src/features/linguistic/rewriter/lib/options.ts
/**
 * Form option lists, examples, and quick adjustments for the Rewriter.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { presetOptions } from "@/lib/random-choice";
import type { RewriteFormValues, TransformationGoal } from "../types";

export const goalOptions: { value: TransformationGoal; label: string; hint: string }[] = [
  { value: "paraphrase", label: "Improve", hint: "Better wording and flow, about the same length." },
  { value: "proofread", label: "Fix errors", hint: "Only spelling, grammar, and punctuation." },
  { value: "shorten", label: "Shorten", hint: "The same message in fewer words." },
  { value: "simplify", label: "Simplify", hint: "Plainer words and shorter sentences." },
  { value: "expand", label: "Expand", hint: "Adds clarity and detail." },
];

export const KEEP_TONE = "same as the original";

export const toneOptions: FieldOption[] = [
  { value: KEEP_TONE, label: "Keep my tone" },
  ...presetOptions(["professional", "friendly", "witty", "formal", "casual", "persuasive", "empathetic"]),
];

export const audienceOptions: FieldOption[] = presetOptions([
  "general readers",
  "software engineers",
  "investors",
  "customers",
  "students",
  "executives",
  "children",
]);

export const examples: { label: string; values: RewriteFormValues }[] = [
  {
    label: "Work email",
    values: {
      original_text: "hey, i didnt get the report yet. can u send it today? need it for the meeting tmrw",
      target_tone: "professional",
      audience: "general readers",
      transformation_goal: "paraphrase",
      custom_instructions: "",
    },
  },
  {
    label: "Too wordy",
    values: {
      original_text:
        "I just wanted to reach out to let you know that, due to the fact that our schedule has changed, we will not be in a position to attend the event that is taking place on Friday.",
      target_tone: KEEP_TONE,
      audience: "general readers",
      transformation_goal: "shorten",
      custom_instructions: "",
    },
  },
  {
    label: "Jargon",
    values: {
      original_text: "We will leverage our synergies to operationalise a holistic onboarding paradigm.",
      target_tone: "friendly",
      audience: "general readers",
      transformation_goal: "simplify",
      custom_instructions: "",
    },
  },
];

/** One-tap changes offered on a finished rewrite. Each re-runs it with one setting changed. */
export const adjustments: { label: string; change: Partial<RewriteFormValues> }[] = [
  { label: "Shorter", change: { transformation_goal: "shorten" } },
  { label: "Simpler", change: { transformation_goal: "simplify" } },
  { label: "More formal", change: { target_tone: "formal" } },
  { label: "Friendlier", change: { target_tone: "friendly" } },
];
