// src/features/practice/joke-coach/lib/schemas.ts
/**
 * Output schemas for the Joke Coach. Field order is the order the model writes them. Calls with a
 * score or a verdict put the reasoning fields first and declare an orderRule.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";
import { AppropriatenessSchema, CrowdReactionSchema } from "../types";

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

export const reviewOutputSchema = z.object({
  how_it_works: z.string(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  rewritten_joke: z.string(),
  changes_made: z.array(z.string()),
  delivery_tips: z.array(z.string()),
  risks: z.array(z.string()),
  backup_punchline: z.string(),
  humor_score: score10,
  originality_score: score10,
  delivery_score: score10,
  appropriateness: AppropriatenessSchema,
  predicted_response: CrowdReactionSchema,
  overall_score: score10,
});

export const REVIEW_ORDER_RULE: OrderRule = {
  reasoning: [
    "how_it_works",
    "strengths",
    "weaknesses",
    "rewritten_joke",
    "changes_made",
    "delivery_tips",
    "risks",
    "backup_punchline",
  ],
  numeric: [
    "humor_score",
    "originality_score",
    "delivery_score",
    "appropriateness",
    "predicted_response",
    "overall_score",
  ],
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
