// src/features/practice/puzzle/types/index.ts
/**
 * Zod schemas + TypeScript types for the Puzzle Generator API
 * (Backend/practice/puzzle/api.md).
 *
 * Puzzle type and cognitive domain accept a preset value, "random" (the server picks one),
 * or a custom free-text value typed by the user.
 */
import { z } from "zod";

export const puzzleTypes = ["riddle", "logic grid", "sequence", "wordplay", "cipher"] as const;
export const cognitiveDomains = ["verbal", "mathematical", "spatial", "lateral"] as const;
export const difficultyLevels = ["novice", "intermediate", "expert", "genius"] as const;

/** Sentinel form value: the server chooses one of the presets at random. */
export const RANDOM_CHOICE = "random";

export const DifficultyLevelSchema = z.enum(difficultyLevels);
export type DifficultyLevel = z.infer<typeof DifficultyLevelSchema>;

export const PuzzleFormSchema = z.object({
  /** Optional: when empty the puzzle can come from any theme. */
  field_of_interest: z.string().trim().max(200).optional().default(""),
  puzzle_type: z
    .string()
    .trim()
    .min(1, "Choose or enter a puzzle type")
    .max(100, "Keep the puzzle type under 100 characters")
    .default("riddle"),
  target_domain: z
    .string()
    .trim()
    .min(1, "Choose or enter a cognitive domain")
    .max(100, "Keep the cognitive domain under 100 characters")
    .default("lateral"),
  difficulty_level: DifficultyLevelSchema.default("intermediate"),
});
export type PuzzleFormValues = z.infer<typeof PuzzleFormSchema>;

export const PuzzleRequestSchema = z.object({
  field_of_interest: z.string(),
  puzzle_type: z.string().min(1),
  target_domain: z.string().min(1),
  difficulty_level: DifficultyLevelSchema,
});
export type PuzzleRequest = z.infer<typeof PuzzleRequestSchema>;

export const PuzzleResponseSchema = z.object({
  puzzler_persona: z.string(),
  puzzle_text: z.string(),
  solution: z.string(),
  cognitive_trigger: z.string(),
  /** The puzzle type actually used (a preset, or the custom value). */
  puzzle_type: z.string().optional(),
  status: z.string().default("success"),
});
export type PuzzleResponse = z.infer<typeof PuzzleResponseSchema>;

export const PuzzleEvaluationRequestSchema = z.object({
  puzzle_context: z.string().min(1),
  puzzle_type: z.string().min(1),
  official_solution: z.string().min(1),
  user_response: z.string().min(1),
});
export type PuzzleEvaluationRequest = z.infer<typeof PuzzleEvaluationRequestSchema>;

export const PuzzleEvaluationResponseSchema = z.object({
  is_correct: z.boolean(),
  accuracy_score: z.number().min(0).max(1),
  evaluation_feedback: z.string(),
  hint_redirection: z.string().nullable().optional(),
  metacognitive_prompt: z.string(),
  status: z.string().default("success"),
});
export type PuzzleEvaluationResponse = z.infer<typeof PuzzleEvaluationResponseSchema>;

export const PuzzleHintRequestSchema = z.object({
  puzzle_context: z.string().min(1),
  puzzle_type: z.string().min(1),
  official_solution: z.string().min(1),
  previous_hints: z.array(z.string()),
});
export type PuzzleHintRequest = z.infer<typeof PuzzleHintRequestSchema>;

export const PuzzleHintResponseSchema = z.object({
  hint: z.string(),
  status: z.string().default("success"),
});
export type PuzzleHintResponse = z.infer<typeof PuzzleHintResponseSchema>;

/** A single answer attempt in a puzzle round, with its evaluation. */
export interface PuzzleAttempt {
  answer: string;
  evaluation: PuzzleEvaluationResponse;
}

/** Persisted state for an in-progress puzzle round (the guess-until-correct game). */
export interface PuzzleRound {
  puzzle: PuzzleResponse;
  attempts: PuzzleAttempt[];
  userAnswer: string;
  /** Hints requested on demand for this puzzle, in the order they were given. */
  hints?: string[];
}
