// src/features/practice/joke-coach/lib/schemas.ts
/**
 * Output schemas for the Joke Coach. Field order is the order the model writes them. Calls with a
 * score or a verdict put the reasoning fields first and declare an orderRule.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";
import {
  AppropriatenessSchema,
  CrowdReactionSchema,
  HumorMechanismSchema,
  JokeCategorySchema,
  SkillLevelSchema,
} from "../types";

const score10 = z.number().min(0).max(10);

export const generateOutputSchema = z.object({
  joke: z.string(),
  setup: z.string(),
  punchline: z.string(),
  humor_type: z.string(),
  difficulty_rating: z.number().int().min(1).max(5),
});

export const GENERATE_ORDER_RULE: OrderRule = {
  reasoning: ["joke", "setup", "punchline", "humor_type"],
  numeric: ["difficulty_rating"],
};

export const evaluateOutputSchema = z.object({
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  feedback: z.string(),
  humor_score: score10,
  originality_score: score10,
  delivery_score: score10,
  appropriateness: AppropriatenessSchema,
  is_recommended: z.boolean(),
  overall_score: score10,
});

export const EVALUATE_ORDER_RULE: OrderRule = {
  reasoning: ["strengths", "weaknesses", "feedback"],
  numeric: [
    "humor_score",
    "originality_score",
    "delivery_score",
    "appropriateness",
    "is_recommended",
    "overall_score",
  ],
};

export const rewriteOutputSchema = z.object({
  rewritten_joke: z.string(),
  setup: z.string(),
  punchline: z.string(),
  changes_made: z.array(z.string()),
  performance_notes: z.string(),
});

export const classifyOutputSchema = z.object({
  structure: z.string(),
  tags: z.array(z.string()),
  similar_joke_styles: z.array(z.string()),
  style: JokeCategorySchema,
  humor_mechanism: HumorMechanismSchema,
  practice_category: SkillLevelSchema,
});

export const CLASSIFY_ORDER_RULE: OrderRule = {
  reasoning: ["structure", "tags", "similar_joke_styles"],
  numeric: ["style", "humor_mechanism", "practice_category"],
};

export const practiceOutputSchema = z.object({
  exercise_type: z.string(),
  exercise_instructions: z.string(),
  practice_joke: z.string(),
  drill_prompt: z.string(),
  success_criteria: z.array(z.string()),
  next_steps: z.array(z.string()),
});

export const practiceFeedbackOutputSchema = z.object({
  strengths: z.array(z.string()),
  gaps: z.array(z.string()),
  feedback: z.string(),
  next_focus: z.string(),
  score: z.number().int().min(0).max(10),
});

export const PRACTICE_FEEDBACK_ORDER_RULE: OrderRule = {
  reasoning: ["strengths", "gaps", "feedback", "next_focus"],
  numeric: ["score"],
};

export const crowdOutputSchema = z.object({
  best_delivery_style: z.string(),
  potential_risks: z.array(z.string()),
  alternative_punchline: z.string(),
  crowd_work_opportunity: z.string(),
  predicted_response: CrowdReactionSchema,
  laugh_probability: z.number().min(0).max(1),
});

export const CROWD_ORDER_RULE: OrderRule = {
  reasoning: ["best_delivery_style", "potential_risks", "alternative_punchline", "crowd_work_opportunity"],
  numeric: ["predicted_response", "laugh_probability"],
};
