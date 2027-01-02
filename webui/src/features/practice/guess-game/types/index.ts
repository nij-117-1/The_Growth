// src/features/practice/guess-game/types/index.ts
/**
 * Zod schemas + TypeScript types for the Guess Game API
 * (Backend/practice/guess_game/api.md).
 */
import { z } from "zod";
import type { PracticeChatMessage } from "@/features/practice/components/chat/types";

/** Preset categories. The form also accepts a custom category typed by the user. */
export const gameCategories = ["word", "movie", "sentence", "book", "celebrity", "song"] as const;
export const gameDifficulties = ["easy", "medium", "hard", "expert"] as const;

/** Sentinel form value: the server chooses a preset (or a tier) at random. */
export const RANDOM_CHOICE = "random";

/** A category is a preset or any short custom text, so the schema accepts any non-empty string. */
export const GameCategorySchema = z
  .string()
  .trim()
  .min(1, "Choose or enter a category")
  .max(100, "Keep the category under 100 characters");
export const GameDifficultySchema = z.enum(gameDifficulties);
export type GameCategory = z.infer<typeof GameCategorySchema>;
export type GameDifficulty = z.infer<typeof GameDifficultySchema>;

export const GameStartFormSchema = z.object({
  category: GameCategorySchema.default(RANDOM_CHOICE),
  difficulty: z.union([GameDifficultySchema, z.literal(RANDOM_CHOICE)]).default(RANDOM_CHOICE),
  vocabulary_theme: z.string().trim().max(200).default(""),
});
export type GameStartFormValues = z.infer<typeof GameStartFormSchema>;

export const GameStartRequestSchema = z.object({
  category: GameCategorySchema,
  difficulty: GameDifficultySchema,
  vocabulary_theme: z.string().optional(),
  /** Answers from earlier games in this session, so they are not repeated. */
  avoid: z.array(z.string()).optional(),
});
export type GameStartRequest = z.infer<typeof GameStartRequestSchema>;

export const GameStartResponseSchema = z.object({
  /** The category actually used (a preset, or the custom value). */
  category: GameCategorySchema,
  /** The difficulty actually used (never "random"). */
  difficulty: GameDifficultySchema,
  mystery_item: z.string(),
  fun_fact: z.string(),
  first_hint: z.string(),
  max_guesses: z.number().int().min(1),
  message: z.string(),
  status: z.string().default("success"),
});
export type GameStartResponse = z.infer<typeof GameStartResponseSchema>;

export const HintRequestSchema = z.object({
  mystery_item: z.string().min(1),
  category: GameCategorySchema,
  previous_hints: z.array(z.string()).default([]),
});
export type HintRequest = z.infer<typeof HintRequestSchema>;

export const HintResponseSchema = z.object({
  hint: z.string(),
  encouragement: z.string(),
  hints_used: z.array(z.string()),
  status: z.string().default("success"),
});
export type HintResponse = z.infer<typeof HintResponseSchema>;

export const GuessRequestSchema = z.object({
  mystery_item: z.string().min(1),
  category: GameCategorySchema,
  difficulty: GameDifficultySchema,
  guess: z.string().min(1).max(200, "Keep it under 200 characters"),
});
export type GuessRequest = z.infer<typeof GuessRequestSchema>;

export const GuessResponseSchema = z.object({
  correct: z.boolean(),
  feedback: z.string(),
  closeness: z.number().min(0).max(1),
  suggestion: z.string(),
  status: z.string().default("success"),
});
export type GuessResponse = z.infer<typeof GuessResponseSchema>;

export const AskRequestSchema = z.object({
  mystery_item: z.string().min(1),
  category: GameCategorySchema,
  question: z.string().trim().min(1).max(200, "Keep it under 200 characters"),
});
export type AskRequest = z.infer<typeof AskRequestSchema>;

export const askAnswers = ["yes", "no", "partly", "unclear"] as const;
export interface AskResponse {
  answer: (typeof askAnswers)[number];
  explanation: string;
  /** True when the question names a specific answer. It must be sent as a guess instead. */
  is_guess: boolean;
}

export const CoachRequestSchema = z.object({
  mystery_item: z.string().min(1),
  category: GameCategorySchema,
  failed_guesses: z.array(z.string()),
  questions: z.array(z.string()).optional(),
  hint_number: z.number().int().min(1),
});
export type CoachRequest = z.infer<typeof CoachRequestSchema>;

export const CoachResponseSchema = z.object({
  coaching: z.string(),
  framework: z.string(),
  partial_reveal: z.string().nullable().optional(),
  should_hint: z.boolean(),
  status: z.string().default("success"),
});
export type CoachResponse = z.infer<typeof CoachResponseSchema>;

/** Persisted client-side session state for a running game. */
export interface GuessGameSession {
  /** Unique per game, so its result is logged once. Games saved before the log existed have none. */
  roundId?: string;
  category: GameCategory;
  difficulty: GameDifficulty;
  mystery_item: string;
  fun_fact: string;
  hints: string[];
  maxGuesses: number;
  guesses: string[];
  solved: boolean;
  /** True once the player chose to reveal the answer. Optional so sessions saved earlier still load. */
  revealed?: boolean;
  /** Yes/no questions asked so far. Optional so sessions saved earlier still load. */
  asked?: string[];
  /** The answered yes/no questions, newest last, shown as "facts so far". Optional so older sessions still load. */
  facts?: GameFact[];
  /** Answers of earlier games in this session, newest last. Optional for the same reason. */
  seen?: string[];
  log: PracticeChatMessage[];
}

/** A yes/no question the model answered. "Unclear" answers are not kept as facts. */
export interface GameFact {
  question: string;
  answer: "yes" | "no" | "partly";
}
