// src/features/practice/riddle/lib/schema.ts
/**
 * Output schemas for the riddle model calls. Field order is the order the model writes the fields.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";

export const riddleOutput = z.object({
  riddle_text: z.string().min(1),
  solution: z.string().min(1),
  cognitive_trigger: z.string().min(1),
});

export const riddleEvaluationOutput = z.object({
  feedback: z.string().min(1),
  thought_redirection: z.string(),
  is_correct: z.boolean(),
});

export const riddleHintOutput = z.object({
  hint: z.string().min(1),
});

export const riddleEvaluationOrder: OrderRule = {
  reasoning: ["feedback", "thought_redirection"],
  numeric: ["is_correct"],
};
