// src/features/practice/foresight-trainer/lib/schemas.ts
/**
 * Output schemas for each Foresight Trainer step. The field order is the order the model writes
 * them. Steps that grade or score put the reasoning first and declare an orderRule.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";
import {
  ChoiceOptionSchema,
  ConsequencesSchema,
  InsightReportSchema,
  ScenarioBlueprintSchema,
  SkillAssessmentSchema,
} from "../types";

const dimensionScore = z.number().int().min(0).max(10);

export const blueprintOutputSchema = ScenarioBlueprintSchema;

export const sceneOutputSchema = z.object({
  scene_narrative: z.string(),
  decision_point: z.string(),
  time_pressure: z.string(),
});

export const nextSceneOutputSchema = sceneOutputSchema.extend({
  difficulty_adjustment: z.string(),
});

export const optionsOutputSchema = z.object({
  options: z.array(ChoiceOptionSchema),
  custom_option_prompt: z.string(),
});

export const evaluationOutputSchema = z.object({
  strengths: z.array(z.string()),
  blind_spots: z.array(z.string()),
  thinking_pattern: z.string(),
  one_lesson: z.string(),
  scores: z.object({
    foresight: dimensionScore,
    empathy: dimensionScore,
    creativity: dimensionScore,
    risk_awareness: dimensionScore,
    reasoning_quality: dimensionScore,
  }),
  overall_score: z.number().min(0).max(10),
});

export const EVALUATION_ORDER_RULE: OrderRule = {
  reasoning: ["strengths", "blind_spots", "thinking_pattern", "one_lesson"],
  numeric: ["scores", "overall_score"],
};

export const consequencesOutputSchema = ConsequencesSchema;

export const insightOutputSchema = InsightReportSchema;

export const progressOutputSchema = z.object({
  overall_growth: z.string(),
  score_trajectory: z.record(z.string(), z.unknown()),
  dominant_pattern: z.string(),
  underused_strengths: z.array(z.string()),
  critical_blind_spot: z.string(),
  best_moment: z.string(),
  recommended_focus: z.string(),
  archetype: z.string(),
  skill_assessment: SkillAssessmentSchema,
});

export const PROGRESS_ORDER_RULE: OrderRule = {
  reasoning: [
    "overall_growth",
    "score_trajectory",
    "dominant_pattern",
    "underused_strengths",
    "critical_blind_spot",
    "best_moment",
    "recommended_focus",
    "archetype",
  ],
  numeric: ["skill_assessment"],
};
