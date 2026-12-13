// src/features/practice/interview/lib/schema.ts
/**
 * Output schemas for the four interview model calls. Each field order is the order the model writes it:
 * reasoning first, then scores and verdicts (enforced by orderRule).
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";
import {
  DifficultySchema,
  NextActionSchema,
  RecommendationSchema,
  TrendSchema,
} from "../types";

const score010 = z.number().min(0).max(10);

export const decideOutput = z.object({
  action_reasoning: z.string(),
  next_action: NextActionSchema,
  directive: z.object({
    action: z.string(),
    question_type: z.string(),
    topic: z.string(),
    difficulty: z.string(),
    focus_area: z.string(),
    should_reference_last_answer: z.boolean(),
    tone_guidance: z.string(),
    constraints: z.string(),
  }),
});

export const decideOrder: OrderRule = {
  reasoning: ["action_reasoning"],
  numeric: ["next_action"],
};

export const questionOutput = z.object({
  question: z.string().min(1),
  topic: z.string(),
  expected_keywords: z.array(z.string()).max(20),
  evaluation_criteria: z.string(),
  red_flags: z.array(z.string()).max(20),
  sample_strong_answer: z.string(),
  sample_weak_answer: z.string(),
  difficulty: DifficultySchema,
});

export const questionOrder: OrderRule = {
  reasoning: [
    "question",
    "topic",
    "expected_keywords",
    "evaluation_criteria",
    "red_flags",
    "sample_strong_answer",
    "sample_weak_answer",
  ],
  numeric: ["difficulty"],
};

export const reviewOutput = z.object({
  strengths: z.array(z.string()).max(12),
  weaknesses: z.array(z.string()).max(12),
  missed_keywords: z.array(z.string()).max(20),
  red_flags_detected: z.array(z.string()).max(20),
  improved_answer: z.string(),
  weak_topics_identified: z.array(z.string()).max(12),
  follow_up_suggestion: z.string(),
  technical_accuracy: score010,
  completeness: score010,
  clarity_score: score010,
  depth_score: score010,
  overall_score: score010,
  recommendation: RecommendationSchema,
});

export const reviewOrder: OrderRule = {
  reasoning: [
    "strengths",
    "weaknesses",
    "missed_keywords",
    "red_flags_detected",
    "improved_answer",
    "weak_topics_identified",
    "follow_up_suggestion",
  ],
  numeric: ["technical_accuracy", "completeness", "clarity_score", "depth_score", "overall_score", "recommendation"],
};

export const progressOutput = z.object({
  updated_profile: z.record(z.string(), z.unknown()),
  performance_trend: TrendSchema,
});

export const progressOrder: OrderRule = {
  reasoning: ["updated_profile"],
  numeric: ["performance_trend"],
};
