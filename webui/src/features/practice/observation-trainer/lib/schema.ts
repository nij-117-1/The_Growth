// src/features/practice/observation-trainer/lib/schema.ts
/**
 * Output schemas for the observation-trainer model calls. Field order is the order the model writes them:
 * reasoning first, then the rating and the score.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";
import { ObservationRatingSchema, ScenarioPrioritySchema } from "../types";

export const describeOutput = z.object({
  detailed_description: z.string().min(1),
  key_elements: z.array(z.string()).max(40),
  subtle_details: z.array(z.string()).max(40),
});

export const evaluatorOutput = z.object({
  accuracy_assessment: z.string().min(1),
  scenario_relevance_assessment: z.string().min(1),
  strengths: z.array(z.string()).max(10),
  areas_for_improvement: z.array(z.string()).max(10),
  scenario_specific_feedback: z.string().min(1),
  feedback_message: z.string().min(1),
  observation_rating: ObservationRatingSchema,
  score_out_of_10: z.number().int().min(1).max(10),
});

export const evaluatorOrder: OrderRule = {
  reasoning: [
    "accuracy_assessment",
    "scenario_relevance_assessment",
    "strengths",
    "areas_for_improvement",
    "scenario_specific_feedback",
    "feedback_message",
  ],
  numeric: ["observation_rating", "score_out_of_10"],
};

export const revealerOutput = z.object({
  missed_details: z
    .array(
      z.object({
        detail: z.string(),
        category: z.string(),
        significance: z.string(),
        scenario_priority: ScenarioPrioritySchema,
      }),
    )
    .max(20),
  scenario_skill_gap: z.string().min(1),
  training_tip: z.string().min(1),
  practice_exercise: z.string().min(1),
  encouragement: z.string().min(1),
  observation_score_if_these_noticed: z.number().int().min(1).max(10),
});

/** One coach reply. The model writes the reply as Markdown text inside the forced tool call. */
export const coachReplyOutput = z.object({
  coach_reply: z.string().min(1),
});

export const revealerOrder: OrderRule = {
  reasoning: ["missed_details", "scenario_skill_gap", "training_tip", "practice_exercise", "encouragement"],
  numeric: ["observation_score_if_these_noticed"],
};
