// src/features/practice/guess-game/actions/index.ts
/**
 * Server Actions for the Guess Game: start, guess, hint, and coach. The game state (answer, hints,
 * guesses) lives in the browser and is passed in on each call, as the Python API did. The model
 * runs here on the server for the signed-in user.
 */
"use server";

import type { z } from "zod";
import { generate } from "../lib/generate";
import { DEFAULT_MAX_GUESSES, MAX_GUESSES_BY_DIFFICULTY } from "../lib/options";
import {
  COACH_INSTRUCTIONS,
  COACH_ORDER_RULE,
  GUESS_INSTRUCTIONS,
  GUESS_ORDER_RULE,
  HINT_INSTRUCTIONS,
  SETUP_INSTRUCTIONS,
  TEMPERATURE,
  coachOutputSchema,
  guessOutputSchema,
  hintOutputSchema,
  setupOutputSchema,
} from "../lib/signatures";
import {
  CoachRequestSchema,
  GameStartFormSchema,
  GameStartRequestSchema,
  GuessRequestSchema,
  HintRequestSchema,
  RANDOM_CHOICE,
  gameCategories,
  gameDifficulties,
  type CoachRequest,
  type CoachResponse,
  type GameDifficulty,
  type GameStartFormValues,
  type GameStartRequest,
  type GameStartResponse,
  type GuessRequest,
  type GuessResponse,
  type HintRequest,
  type HintResponse,
} from "../types";

/** Validates the input like the old API did. Throws the first zod message, or the fallback. */
function assertValid<S extends z.ZodType>(schema: S, input: unknown, fallback: string): void {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0]?.message ?? fallback);
}

function listText(items: readonly string[]): string {
  return items.length ? JSON.stringify(items, null, 2) : "";
}

/** Returns a preset at random when the user picked "Random"; otherwise the value as typed. */
function resolveCategory(value: string): string {
  if (value === RANDOM_CHOICE) return gameCategories[Math.floor(Math.random() * gameCategories.length)];
  return value;
}

/** Picks a difficulty tier at random when the user picked "Random". */
function resolveDifficulty(value: GameDifficulty | typeof RANDOM_CHOICE): GameDifficulty {
  if (value === RANDOM_CHOICE) return gameDifficulties[Math.floor(Math.random() * gameDifficulties.length)];
  return value;
}

export async function startGameAction(input: GameStartFormValues): Promise<GameStartResponse> {
  assertValid(GameStartFormSchema, input, "Invalid game start request");

  const payload: GameStartRequest = {
    category: resolveCategory(input.category),
    difficulty: resolveDifficulty(input.difficulty),
  };
  if (input.vocabulary_theme.trim()) payload.vocabulary_theme = input.vocabulary_theme.trim();
  assertValid(GameStartRequestSchema, payload, "Invalid game start payload");

  const setup = await generate({
    instructions: SETUP_INSTRUCTIONS,
    sections: [
      { label: "Category", value: payload.category },
      { label: "Difficulty", value: payload.difficulty },
      { label: "Vocabulary theme", value: payload.vocabulary_theme ?? "" },
      // A fresh ID per game, so the model does not pick the same mystery item every time.
      { label: "Variety seed", value: globalThis.crypto.randomUUID() },
    ],
    schema: setupOutputSchema,
    toolName: "return_game_setup",
    toolDescription: "Return the hidden mystery item, its first hint, and a fun fact.",
    temperature: TEMPERATURE,
  });

  return {
    category: payload.category,
    difficulty: payload.difficulty,
    mystery_item: setup.mystery_item,
    fun_fact: setup.fun_fact,
    first_hint: setup.hint_1,
    max_guesses: MAX_GUESSES_BY_DIFFICULTY[payload.difficulty] ?? DEFAULT_MAX_GUESSES,
    message: `New ${payload.difficulty.toUpperCase()} ${payload.category} game started!`,
    status: "success",
  };
}

export async function guessAction(input: GuessRequest): Promise<GuessResponse> {
  assertValid(GuessRequestSchema, input, "Invalid guess request");

  const data = await generate({
    instructions: GUESS_INSTRUCTIONS,
    sections: [
      { label: "Mystery item", value: input.mystery_item },
      { label: "Category", value: input.category },
      { label: "Difficulty", value: input.difficulty },
      { label: "User's guess", value: input.guess },
    ],
    schema: guessOutputSchema,
    toolName: "return_guess_evaluation",
    toolDescription: "Return the feedback on the user's guess, its closeness, and a suggestion.",
    temperature: TEMPERATURE,
    orderRule: GUESS_ORDER_RULE,
  });

  return {
    correct: data.is_correct,
    feedback: data.feedback,
    closeness: data.closeness_score,
    suggestion: data.suggestion,
    status: "success",
  };
}

export async function hintAction(input: HintRequest): Promise<HintResponse> {
  assertValid(HintRequestSchema, input, "Invalid hint request");

  const data = await generate({
    instructions: HINT_INSTRUCTIONS,
    sections: [
      { label: "Mystery item (hidden from the user)", value: input.mystery_item },
      { label: "Category", value: input.category },
      { label: "Hints already given", value: listText(input.previous_hints) },
      { label: "Hint number", value: String(input.previous_hints.length + 1) },
    ],
    schema: hintOutputSchema,
    toolName: "return_hint",
    toolDescription: "Return the next hint and an encouraging message.",
    temperature: TEMPERATURE,
  });

  return {
    hint: data.new_hint,
    encouragement: data.hint_encouragement,
    hints_used: [...input.previous_hints, data.new_hint],
    status: "success",
  };
}

export async function coachAction(input: CoachRequest): Promise<CoachResponse> {
  assertValid(CoachRequestSchema, input, "Invalid coach request");

  const data = await generate({
    instructions: COACH_INSTRUCTIONS,
    sections: [
      { label: "Mystery item", value: input.mystery_item },
      { label: "Category", value: input.category },
      { label: "Failed guesses", value: listText(input.failed_guesses) },
      { label: "Hint stage", value: String(input.hint_number) },
    ],
    schema: coachOutputSchema,
    toolName: "return_game_coaching",
    toolDescription: "Return coaching guidance, a thinking framework, and whether to suggest a hint.",
    temperature: TEMPERATURE,
    orderRule: COACH_ORDER_RULE,
  });

  return {
    coaching: data.coaching_message,
    framework: data.thinking_framework,
    partial_reveal: data.partial_reveal?.trim() ? data.partial_reveal.trim() : null,
    should_hint: data.ask_for_hint,
    status: "success",
  };
}
