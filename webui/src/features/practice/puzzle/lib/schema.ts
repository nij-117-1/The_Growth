// src/features/practice/puzzle/lib/schema.ts
/**
 * Output schemas for the puzzle model calls. Field order is the order the model writes the fields.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";

export const puzzleOutput = z.object({
  /** Chosen first, so the clues are written to fit it. Not shown or stored. Same shape as the riddle generator. */
  answer: z.string().min(1),
  puzzler_persona: z.string().min(1),
  puzzle_text: z.string().min(1),
  solution: z.string().min(1),
  cognitive_trigger: z.string().min(1),
});

export const puzzleEvaluationOutput = z.object({
  evaluation_feedback: z.string().min(1),
  hint_redirection: z.string(),
  metacognitive_prompt: z.string().min(1),
  is_correct: z.boolean(),
  accuracy_score: z.number().min(0).max(1),
});

export const puzzleHintOutput = z.object({
  hint: z.string().min(1),
});

export const puzzleEvaluationOrder: OrderRule = {
  reasoning: ["evaluation_feedback", "hint_redirection", "metacognitive_prompt"],
  numeric: ["is_correct", "accuracy_score"],
};
