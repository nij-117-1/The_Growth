// src/features/practice/puzzle/actions/index.ts
/**
 * Server Actions for the Puzzle Generator: generate a puzzle, evaluate an answer, give a hint,
 * and reveal the solution. The model runs on the server with the signed-in user's AI settings.
 * The solution is sealed on the server and opened only here.
 */
"use server";

import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import type { ModelTier } from "@/features/ai/types";
import { runStructured, type StructuredInput } from "@/features/ai/lib/structured";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { resolveLogicContext } from "../../logic-games/lib/place.server";
import type { LogicWhere } from "../../logic-games/lib/place";
import { EVALUATOR_INSTRUCTIONS, HINT_INSTRUCTIONS, PUZZLE_INSTRUCTIONS } from "../lib/prompts";
import { openSolution, sealSolution } from "../lib/seal";
import {
  puzzleEvaluationOrder,
  puzzleEvaluationOutput,
  puzzleHintOutput,
  puzzleOutput,
} from "../lib/schema";
import {
  PuzzleEvaluationRequestSchema,
  PuzzleFormSchema,
  PuzzleHintRequestSchema,
  PuzzleRequestSchema,
  PuzzleRevealRequestSchema,
  RANDOM_CHOICE,
  cognitiveDomains,
  difficultyLevels,
  puzzleTypes,
  type DifficultyLevel,
  type PuzzleEvaluationRequest,
  type PuzzleEvaluationResponse,
  type PuzzleFormValues,
  type PuzzleHintRequest,
  type PuzzleHintResponse,
  type PuzzleRequest,
  type PuzzleResponse,
  type PuzzleRevealRequest,
  type PuzzleRevealResponse,
} from "../types";

const GENERATE_TEMPERATURE = 0.7;
const EVALUATE_TEMPERATURE = 0.2;
const HINT_TEMPERATURE = 0.4;

/** One structured call for the signed-in user. Throws a readable error when the model fails. */
async function runModel<S extends z.ZodType>(
  options: Omit<StructuredInput<S>, "client" | "modelName" | "temperature">,
  temperature: number,
  /** Which of the user's models to use. Defaults to complex. */
  tier?: ModelTier,
): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser({ tier });
  const result = await runStructured({ ...options, client, modelName, temperature });
  if (!result.ok) throw new UserFacingError(result.error);
  return result.data;
}

/** Returns a preset at random when the user picked "Random"; otherwise the value as typed. */
function resolveChoice(value: string, presets: readonly string[]): string {
  if (value === RANDOM_CHOICE) return presets[Math.floor(Math.random() * presets.length)];
  return value;
}

/** Picks a difficulty tier at random when the user picked "Random". */
function resolveDifficulty(value: DifficultyLevel | typeof RANDOM_CHOICE): DifficultyLevel {
  if (value === RANDOM_CHOICE) return difficultyLevels[Math.floor(Math.random() * difficultyLevels.length)];
  return value;
}

export async function generatePuzzleAction(
  input: PuzzleFormValues,
  /** The session's skill and subskill. Null for General. The server checks it belongs to the person. */
  where: LogicWhere | null = null,
): Promise<ActionResult<PuzzleResponse>> {
  return safeAction(async () => {
    const form = PuzzleFormSchema.safeParse(input);
    if (!form.success) throw new UserFacingError("Invalid puzzle request");

    const { username } = await validateIdentity();
    const context = await resolveLogicContext(username, where, form.data.field_of_interest);
    const topic = context.topic;
    const puzzleType = resolveChoice(form.data.puzzle_type, puzzleTypes);
    const targetDomain = resolveChoice(form.data.target_domain, cognitiveDomains);
    const difficulty = resolveDifficulty(form.data.difficulty_level);

    const payload: PuzzleRequest = {
      field_of_interest: topic,
      puzzle_type: puzzleType,
      target_domain: targetDomain,
      difficulty_level: difficulty,
    };
    const request = PuzzleRequestSchema.safeParse(payload);
    if (!request.success) throw new UserFacingError("Invalid puzzle payload");

    const output = await runModel(
      {
        instructions: PUZZLE_INSTRUCTIONS,
        sections: [
          { label: "Skill", value: context.skill ?? "None (General)" },
          { label: "Subskill", value: context.subskill ?? "None" },
          {
            label: "Field of interest",
            value: topic || "Not chosen: pick any theme that suits the puzzle.",
          },
          { label: "Puzzle type", value: request.data.puzzle_type },
          { label: "Target cognitive domain", value: request.data.target_domain },
          { label: "Difficulty level", value: request.data.difficulty_level },
          { label: "Variety seed", value: globalThis.crypto.randomUUID() },
        ],
        schema: puzzleOutput,
        toolName: "write_puzzle",
        toolDescription: "Return a new puzzle with its persona, the puzzle text, the solution, and the cognitive trigger.",
      },
      GENERATE_TEMPERATURE,
      "light",
    );
    return {
      puzzler_persona: output.puzzler_persona,
      puzzle_text: output.puzzle_text,
      cognitive_trigger: output.cognitive_trigger,
      sealed_solution: sealSolution(output.solution),
      puzzle_type: request.data.puzzle_type,
      target_domain: request.data.target_domain,
      difficulty_level: request.data.difficulty_level,
      status: "success",
    };
  });
}

export async function evaluatePuzzleAction(
  input: PuzzleEvaluationRequest,
): Promise<ActionResult<PuzzleEvaluationResponse>> {
  return safeAction(async () => {
    const parsed = PuzzleEvaluationRequestSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Invalid puzzle answer");
    const data = parsed.data;
    const solution = openSolution(data.sealed_solution);

    const output = await runModel(
      {
        instructions: EVALUATOR_INSTRUCTIONS,
        sections: [
          { label: "Puzzle", value: data.puzzle_context },
          { label: "Puzzle type", value: data.puzzle_type },
          { label: "Official solution", value: solution },
          { label: "User response", value: data.user_response },
        ],
        schema: puzzleEvaluationOutput,
        toolName: "evaluate_puzzle_answer",
        toolDescription: "Return the verdict, the accuracy score, the feedback, the hint, and the metacognitive prompt.",
        orderRule: puzzleEvaluationOrder,
      },
      EVALUATE_TEMPERATURE,
    );
    return {
      is_correct: output.is_correct,
      accuracy_score: output.accuracy_score,
      evaluation_feedback: output.evaluation_feedback,
      // The hint is only given for a wrong answer, as the Python service did.
      hint_redirection: output.is_correct ? null : output.hint_redirection,
      metacognitive_prompt: output.metacognitive_prompt,
      status: "success",
    };
  });
}

/** On-demand hint. Works before any attempt and never reveals the solution. */
export async function puzzleHintAction(input: PuzzleHintRequest): Promise<ActionResult<PuzzleHintResponse>> {
  return safeAction(async () => {
    const parsed = PuzzleHintRequestSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Invalid hint request");
    const data = parsed.data;
    const solution = openSolution(data.sealed_solution);

    const previous = data.previous_hints.map((hint, index) => `${index + 1}. ${hint}`).join("\n");

    const output = await runModel(
      {
        instructions: HINT_INSTRUCTIONS,
        sections: [
          { label: "Puzzle", value: data.puzzle_context },
          { label: "Puzzle type", value: data.puzzle_type },
          { label: "Official solution", value: solution },
          { label: "Hints already given", value: previous || "None yet." },
        ],
        schema: puzzleHintOutput,
        toolName: "write_puzzle_hint",
        toolDescription: "Return one hint that nudges the user toward the answer without revealing it.",
      },
      HINT_TEMPERATURE,
      "light",
    );
    return { hint: output.hint, status: "success" };
  });
}

/** Returns the solution for a puzzle the learner has chosen to reveal. */
export async function revealPuzzleSolutionAction(
  input: PuzzleRevealRequest,
): Promise<ActionResult<PuzzleRevealResponse>> {
  return safeAction(async () => {
    const parsed = PuzzleRevealRequestSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Invalid reveal request");
    return { solution: openSolution(parsed.data.sealed_solution), status: "success" };
  });
}
