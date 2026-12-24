// src/features/practice/grader/types/index.ts
/**
 * Zod schemas + TypeScript types for the Performance Grader API
 * (Backend/assessment/grader/api.md).
 */
import { z } from "zod";

export const expectedLevels = ["beginner", "intermediate", "expert"] as const;

// The backend accepts any value for `expected_level` ("any value accepted"),
// so the schema is a free-form string with a suggested preset list above.
export const ExpectedLevelSchema = z
  .string()
  .trim()
  .min(1, "Expected level is required")
  .max(100, "Expected level is too long");
export type ExpectedLevel = z.infer<typeof ExpectedLevelSchema>;

export const GradingResponseSchema = z.object({
  combined_analysis: z.string(),
  score: z.number().min(0).max(10),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  detailed_feedback: z.string(),
  // Optional so grades saved before these fields existed stay readable.
  top_fix: z.string().optional(),
  improved_answer: z.string().optional(),
  is_target_met: z.boolean(),
  status: z.string().default("success"),
});
export type GradingResponse = z.infer<typeof GradingResponseSchema>;

export const GraderFormSchema = z.object({
  // Only the question is required. An empty scenario or objective is judged from the question alone.
  scenario: z.string().trim().max(500, "Keep the situation under 500 characters").default(""),
  question_asked: z
    .string()
    .trim()
    .min(1, "Enter the question or task you answered")
    .max(2000, "Keep the question under 2000 characters"),
  target_objective: z.string().trim().max(1000, "Keep the goal under 1000 characters").default(""),
  expected_level: ExpectedLevelSchema.default("intermediate"),
  user_answer_text: z.string().trim().max(5000, "Keep the answer under 5000 characters").default(""),
});
export type GraderFormValues = z.infer<typeof GraderFormSchema>;

export interface GraderPayload extends GraderFormValues {
  image: File | null;
}

export interface TheoreticalGradingPayload {
  scenario: string;
  question_asked: string;
  target_objective: string;
  expected_level: string;
  user_answer_text: string;
  image?: File | null;
}
