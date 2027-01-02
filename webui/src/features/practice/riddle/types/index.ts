// src/features/practice/riddle/types/index.ts
/**
 * Zod schemas + TypeScript types for the Riddle Generator API
 * (Backend/practice/riddle/api.md).
 *
 * Riddle type and cognitive domain accept a preset value, "random" (the server picks one),
 * or a custom free-text value typed by the user. The topic is optional.
 */
import { z } from "zod";

export const riddleTypes = ["classic riddle", "wordplay", "logic riddle", "lateral riddle", "cryptic clue"] as const;
export const cognitiveDomains = ["verbal", "mathematical", "spatial", "lateral"] as const;
export const difficultyLevels = ["novice", "intermediate", "expert", "genius"] as const;

/** Sentinel form value: the server chooses one of the presets at random. */
export const RANDOM_CHOICE = "random";

export const DifficultyLevelSchema = z.enum(difficultyLevels);
export type DifficultyLevel = z.infer<typeof DifficultyLevelSchema>;

/** Difficulty on the form: one of the tiers, or "random" (the server picks one). */
export const DifficultyFormSchema = z.union([DifficultyLevelSchema, z.literal(RANDOM_CHOICE)]);

export const RiddleFormSchema = z.object({
  /** Optional: when empty the riddle can come from any theme. */
  field_of_interest: z.string().trim().max(200).optional().default(""),
  riddle_type: z
    .string()
    .trim()
    .min(1, "Choose or enter a riddle type")
    .max(100, "Keep the riddle type under 100 characters")
    .default(RANDOM_CHOICE),
  target_domain: z
    .string()
    .trim()
    .min(1, "Choose or enter a cognitive domain")
    .max(100, "Keep the cognitive domain under 100 characters")
    .default(RANDOM_CHOICE),
  difficulty_level: DifficultyFormSchema.default(RANDOM_CHOICE),
});
export type RiddleFormValues = z.infer<typeof RiddleFormSchema>;

export const RiddleRequestSchema = z.object({
  field_of_interest: z.string(),
  riddle_type: z.string().min(1),
  target_domain: z.string().min(1),
  difficulty_level: DifficultyLevelSchema,
});
export type RiddleRequest = z.infer<typeof RiddleRequestSchema>;

export const RiddleResponseSchema = z.object({
  riddle_text: z.string(),
  solution: z.string(),
  cognitive_trigger: z.string(),
  /** The riddle type actually used (a preset, or the custom value). */
  riddle_type: z.string().optional(),
  /** The cognitive domain actually used (a preset, or the custom value). */
  target_domain: z.string().optional(),
  /** The difficulty the riddle was generated at. */
  difficulty_level: DifficultyLevelSchema.optional(),
  status: z.string().default("success"),
});
export type RiddleResponse = z.infer<typeof RiddleResponseSchema>;

export const RiddleEvaluationRequestSchema = z.object({
  riddle_text: z.string().min(1),
  solution: z.string().min(1),
  user_answer: z.string().min(1),
});
export type RiddleEvaluationRequest = z.infer<typeof RiddleEvaluationRequestSchema>;

export const RiddleEvaluationResponseSchema = z.object({
  is_correct: z.boolean(),
  feedback: z.string(),
  thought_redirection: z.string(),
  status: z.string().default("success"),
});
export type RiddleEvaluationResponse = z.infer<typeof RiddleEvaluationResponseSchema>;

export const RiddleHintRequestSchema = z.object({
  riddle_context: z.string().min(1),
  riddle_type: z.string().min(1),
  official_solution: z.string().min(1),
  previous_hints: z.array(z.string()),
});
export type RiddleHintRequest = z.infer<typeof RiddleHintRequestSchema>;

export const RiddleHintResponseSchema = z.object({
  hint: z.string(),
  status: z.string().default("success"),
});
export type RiddleHintResponse = z.infer<typeof RiddleHintResponseSchema>;

/** A single answer attempt in a riddle round, with its evaluation. */
export interface RiddleAttempt {
  answer: string;
  evaluation: RiddleEvaluationResponse;
}

/** Persisted state for an in-progress riddle round (the guess-until-correct game). */
export interface RiddleRound {
  /** Unique per round, so its result is logged once. Rounds saved before the log existed have none. */
  id?: string;
  riddle: RiddleResponse;
  attempts: RiddleAttempt[];
  userAnswer: string;
  /** Hints requested on demand for this riddle, in the order they were given. */
  hints?: string[];
  /** Whether the solution panel is open. */
  solutionVisible?: boolean;
  /** True once the solution was opened before the riddle was solved. */
  gaveUp?: boolean;
}

/** A finished or abandoned riddle kept in the local history list. */
export interface RiddleHistoryEntry {
  id: string;
  /** ISO time the riddle was archived. */
  savedAt: string;
  round: RiddleRound;
}
