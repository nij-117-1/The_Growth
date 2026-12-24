// src/features/practice/grader/lib/schema.ts
/**
 * Output schema for the performance grader. Field order is the order the model writes the fields:
 * reasoning first, then the score and the verdict.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";

export const gradingOutput = z.object({
  combined_analysis: z.string().min(1),
  strengths: z.array(z.string()).max(10),
  weaknesses: z.array(z.string()).max(10),
  detailed_feedback: z.string().min(1),
  top_fix: z.string().min(1),
  improved_answer: z.string().min(1),
  score: z.number().min(0).max(10),
  is_target_met: z.boolean(),
});

export const gradingOrder: OrderRule = {
  reasoning: ["combined_analysis", "strengths", "weaknesses", "detailed_feedback", "top_fix", "improved_answer"],
  numeric: ["score", "is_target_met"],
};
