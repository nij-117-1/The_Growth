// src/features/practice/interview/lib/schema.ts
/**
 * Output schemas for the two interview model calls. Each field order is the order the model writes it:
 * reasoning first, then the enums and scores (enforced by orderRule).
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";
import { DifficultySchema, QuestionTypeSchema, RecommendationSchema } from "../types";

const score010 = z.number().min(0).max(10);

export const planQuestionOutput = z.object({
  plan_reasoning: z.string(),
  focus_area: z.string(),
  topic: z.string(),
  question: z.string().min(1),
  expected_keywords: z.array(z.string()).max(20),
  evaluation_criteria: z.string(),
  red_flags: z.array(z.string()).max(20),
  sample_strong_answer: z.string(),
  sample_weak_answer: z.string(),
  question_type: QuestionTypeSchema,
  difficulty: DifficultySchema,
});

export const planQuestionOrder: OrderRule = {
  reasoning: [
    "plan_reasoning",
    "focus_area",
    "topic",
    "question",
    "expected_keywords",
    "evaluation_criteria",
    "red_flags",
    "sample_strong_answer",
    "sample_weak_answer",
  ],
  numeric: ["question_type", "difficulty"],
};

export const reviewOutput = z.object({
  strengths: z.array(z.string()).max(12),
  weaknesses: z.array(z.string()).max(12),
  missed_keywords: z.array(z.string()).max(20),
  improved_answer: z.string(),
  follow_up_suggestion: z.string(),
  technical_accuracy: score010,
  completeness: score010,
  clarity_score: score010,
  depth_score: score010,
  overall_score: score010,
  recommendation: RecommendationSchema,
});

export const reviewOrder: OrderRule = {
  reasoning: ["strengths", "weaknesses", "missed_keywords", "improved_answer", "follow_up_suggestion"],
  numeric: ["technical_accuracy", "completeness", "clarity_score", "depth_score", "overall_score", "recommendation"],
};
