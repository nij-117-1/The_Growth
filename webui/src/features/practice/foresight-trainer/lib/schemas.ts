// src/features/practice/foresight-trainer/lib/schemas.ts
/**
 * Output schemas for the model's structured calls. Key order is the order the model writes them.
 * In every call that scores, the reasoning keys come before the scores, which orderRule checks.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";
import {
  ChoiceOptionSchema,
  DifficultySchema,
  ScenarioBlueprintSchema,
  ScoresSchema,
  StakesSchema,
} from "../types";

export const startOutputSchema = z.object({
  resolved: z.object({
    role: z.string(),
    theme: z.string(),
    setting: z.string(),
    difficulty: DifficultySchema,
    stakes: StakesSchema,
  }),
  blueprint: ScenarioBlueprintSchema,
  scene: z.object({
    scene_narrative: z.string(),
    decision_point: z.string(),
    time_pressure: z.string(),
  }),
  options: z.array(ChoiceOptionSchema),
  custom_option_prompt: z.string(),
});

/** The coach's reasoning about a choice. Written before any score. */
const coachFields = {
  strengths: z.array(z.string()),
  blind_spots: z.array(z.string()),
  thinking_pattern: z.string(),
  one_lesson: z.string(),
  bias_alert: z.string(),
  growth_edge: z.string(),
  coaching_question: z.string(),
};

/** Review only: the story does not move, so there are no consequences and no next scene. */
export const reviewOutputSchema = z.object({
  ...coachFields,
  scores: ScoresSchema,
});

const consequenceFields = {
  immediate_effects: z.array(z.string()),
  delayed_effects: z.array(z.string()),
  hidden_reveal: z.string(),
  new_complication: z.string(),
  world_state_update: z.string(),
};

const nextSceneSchema = z.object({
  scene_narrative: z.string(),
  decision_point: z.string(),
  time_pressure: z.string(),
  difficulty_adjustment: z.string(),
});

/** Commit: the review, what follows, the next scene (null on the final scene), then the scores. */
export const decisionOutputSchema = z.object({
  ...coachFields,
  ...consequenceFields,
  next_scene: nextSceneSchema.nullable(),
  next_options: z.array(ChoiceOptionSchema).nullable(),
  custom_option_prompt: z.string().nullable(),
  scores: ScoresSchema,
});

export const REVIEW_ORDER_RULE: OrderRule = {
  reasoning: Object.keys(coachFields),
  numeric: ["scores"],
};

export const DECISION_ORDER_RULE: OrderRule = {
  reasoning: [
    ...Object.keys(coachFields),
    ...Object.keys(consequenceFields),
    "next_scene",
    "next_options",
    "custom_option_prompt",
  ],
  numeric: ["scores"],
};
