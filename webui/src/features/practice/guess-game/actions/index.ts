// src/features/practice/guess-game/actions/index.ts
/**
 * Server Actions for the Guess Game: start, guess, hint, and coach. The game state (answer, hints,
 * guesses) lives in the browser and is passed in on each call, as the Python API did. The model
 * runs here on the server for the signed-in user.
 */
"use server";

import type { z } from "zod";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { resolveLogicContext } from "../../logic-games/lib/place.server";
import type { LogicWhere } from "../../logic-games/lib/place";
import { generate } from "../lib/generate";
import { DEFAULT_MAX_GUESSES, MAX_GUESSES_BY_DIFFICULTY } from "../lib/options";
import { isExactMatch, redactAnswer } from "../lib/game-state";
import {
  ASK_INSTRUCTIONS,
  ASK_ORDER_RULE,
  askOutputSchema,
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
  AskRequestSchema,
  CoachRequestSchema,
  GameStartFormSchema,
  GameStartRequestSchema,
  GuessRequestSchema,
  HintRequestSchema,
  RANDOM_CHOICE,
  type AskRequest,
  type AskResponse,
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
  if (!result.success) throw new UserFacingError(result.error.issues[0]?.message ?? fallback);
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

export async function startGameAction(
  input: GameStartFormValues,
  avoid: string[] = [],
  /** The session's skill and subskill. Null for General. The server checks it belongs to the person. */
  where: LogicWhere | null = null,
): Promise<ActionResult<GameStartResponse>> {
  return safeAction(async () => {
    assertValid(GameStartFormSchema, input, "Invalid game start request");

    const { username } = await validateIdentity();
    // In a subskill session the subskill is the category. Otherwise the chosen category (or a random one) is used.
    const typedCategory = input.category === RANDOM_CHOICE ? "" : input.category;
    const context = await resolveLogicContext(username, where, typedCategory);
    const fromPlace = context.topic;
    const payload: GameStartRequest = {
      category: fromPlace || resolveCategory(input.category),
      difficulty: resolveDifficulty(input.difficulty),
    };
    if (input.vocabulary_theme.trim()) payload.vocabulary_theme = input.vocabulary_theme.trim();
    if (avoid.length) payload.avoid = avoid.slice(-20);
    assertValid(GameStartRequestSchema, payload, "Invalid game start payload");

    const setup = await generate({
      instructions: SETUP_INSTRUCTIONS,
      sections: [
        { label: "Skill", value: context.skill ?? "None (General)" },
        { label: "Subskill", value: context.subskill ?? "None" },
        { label: "Category", value: payload.category },
        { label: "Difficulty", value: payload.difficulty },
        { label: "Vocabulary theme", value: payload.vocabulary_theme ?? "" },
        { label: "Already played", value: listText(payload.avoid ?? []) },
        // A fresh ID per game, so the model does not pick the same mystery item every time.
        { label: "Variety seed", value: globalThis.crypto.randomUUID() },
      ],
      schema: setupOutputSchema,
      toolName: "return_game_setup",
      toolDescription: "Return the hidden mystery item, its first hint, and a fun fact.",
      temperature: TEMPERATURE,
      tier: "light",
    });

    return {
      category: payload.category,
      difficulty: payload.difficulty,
      mystery_item: setup.mystery_item,
      fun_fact: setup.fun_fact,
      first_hint: redactAnswer(setup.hint_1, setup.mystery_item),
      max_guesses: MAX_GUESSES_BY_DIFFICULTY[payload.difficulty] ?? DEFAULT_MAX_GUESSES,
      message: `New ${payload.difficulty.toUpperCase()} ${payload.category} game started!`,
      status: "success",
    };
  });
}

export async function guessAction(input: GuessRequest): Promise<ActionResult<GuessResponse>> {
  return safeAction(async () => {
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
      tier: "light",
    });

    const correct = data.is_correct || isExactMatch(input.guess, input.mystery_item);
    const hide = (text: string) => (correct ? text : redactAnswer(text, input.mystery_item));
    return {
      correct,
      feedback: hide(data.feedback),
      closeness: correct ? 1 : data.closeness_score,
      suggestion: hide(data.suggestion),
      status: "success",
    };
  });
}

export async function hintAction(input: HintRequest): Promise<ActionResult<HintResponse>> {
  return safeAction(async () => {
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
      tier: "light",
    });

    const newHint = redactAnswer(data.new_hint, input.mystery_item);
    return {
      hint: newHint,
      encouragement: redactAnswer(data.hint_encouragement, input.mystery_item),
      hints_used: [...input.previous_hints, newHint],
      status: "success",
    };
  });
}

export async function coachAction(input: CoachRequest): Promise<ActionResult<CoachResponse>> {
  return safeAction(async () => {
    assertValid(CoachRequestSchema, input, "Invalid coach request");

    const data = await generate({
      instructions: COACH_INSTRUCTIONS,
      sections: [
        { label: "Mystery item", value: input.mystery_item },
        { label: "Category", value: input.category },
        { label: "Failed guesses", value: listText(input.failed_guesses) },
        { label: "Questions already asked", value: listText(input.questions ?? []) },
        { label: "Hint stage", value: String(input.hint_number) },
      ],
      schema: coachOutputSchema,
      toolName: "return_game_coaching",
      toolDescription: "Return coaching guidance, a thinking framework, and whether to suggest a hint.",
      temperature: TEMPERATURE,
      orderRule: COACH_ORDER_RULE,
      tier: "light",
    });

    const hide = (text: string) => redactAnswer(text, input.mystery_item);
    return {
      coaching: hide(data.coaching_message),
      framework: hide(data.thinking_framework),
      partial_reveal: data.partial_reveal?.trim() ? hide(data.partial_reveal.trim()) : null,
      should_hint: data.ask_for_hint,
      status: "success",
    };
  });
}

export async function askAction(input: AskRequest): Promise<ActionResult<AskResponse>> {
  return safeAction(async () => {
    assertValid(AskRequestSchema, input, "Invalid question");

    const data = await generate({
      instructions: ASK_INSTRUCTIONS,
      sections: [
        { label: "Mystery item (hidden from the user)", value: input.mystery_item },
        { label: "Category", value: input.category },
        { label: "User's question", value: input.question },
      ],
      schema: askOutputSchema,
      toolName: "return_question_answer",
      toolDescription: "Return the yes/no answer to the user's question.",
      temperature: TEMPERATURE,
      orderRule: ASK_ORDER_RULE,
      tier: "light",
    });

    return {
      answer: data.answer,
      explanation: redactAnswer(data.explanation, input.mystery_item),
      is_guess: data.is_guess,
    };
  });
}
