// src/features/practice/riddle/actions/index.ts
/**
 * Server Actions for the Riddle Generator: generate a riddle, evaluate an answer, and give a hint.
 * The model runs on the server with the signed-in user's AI settings.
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
import { RIDDLE_EVALUATOR_INSTRUCTIONS, RIDDLE_HINT_INSTRUCTIONS, RIDDLE_INSTRUCTIONS } from "../lib/prompts";
import {
  riddleEvaluationOrder,
  riddleEvaluationOutput,
  riddleHintOutput,
  riddleOutput,
} from "../lib/schema";
import {
  RiddleEvaluationRequestSchema,
  RiddleFormSchema,
  RiddleHintRequestSchema,
  RiddleRequestSchema,
  RANDOM_CHOICE,
  cognitiveDomains,
  difficultyLevels,
  riddleTypes,
  type DifficultyLevel,
  type RiddleEvaluationRequest,
  type RiddleEvaluationResponse,
  type RiddleFormValues,
  type RiddleHintRequest,
  type RiddleHintResponse,
  type RiddleRequest,
  type RiddleResponse,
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

export async function generateRiddleAction(
  input: RiddleFormValues,
  /** The session's skill and subskill. Null for General. The server checks it belongs to the person. */
  where: LogicWhere | null = null,
): Promise<ActionResult<RiddleResponse>> {
  return safeAction(async () => {
    const form = RiddleFormSchema.safeParse(input);
    if (!form.success) throw new UserFacingError("Invalid riddle request");

    const { username } = await validateIdentity();
    const context = await resolveLogicContext(username, where, form.data.field_of_interest);
    const topic = context.topic;
    const riddleType = resolveChoice(form.data.riddle_type, riddleTypes);
    const targetDomain = resolveChoice(form.data.target_domain, cognitiveDomains);
    const difficulty = resolveDifficulty(form.data.difficulty_level);

    const payload: RiddleRequest = {
      field_of_interest: topic,
      riddle_type: riddleType,
      target_domain: targetDomain,
      difficulty_level: difficulty,
    };
    const request = RiddleRequestSchema.safeParse(payload);
    if (!request.success) throw new UserFacingError("Invalid riddle payload");

    const output = await runModel(
      {
        instructions: RIDDLE_INSTRUCTIONS,
        sections: [
          { label: "Skill", value: context.skill ?? "None (General)" },
          { label: "Subskill", value: context.subskill ?? "None" },
          {
            label: "Field of interest",
            value: topic || "Not chosen: pick any theme that suits the riddle.",
          },
          { label: "Riddle type", value: request.data.riddle_type },
          { label: "Target cognitive domain", value: request.data.target_domain },
          { label: "Difficulty level", value: request.data.difficulty_level },
          { label: "Variety seed", value: globalThis.crypto.randomUUID() },
        ],
        schema: riddleOutput,
        toolName: "write_riddle",
        toolDescription: "Return a new riddle with its solution and the cognitive trigger it trains.",
      },
      GENERATE_TEMPERATURE,
      "light",
    );
    return {
      riddle_text: output.riddle_text,
      solution: output.solution,
      cognitive_trigger: output.cognitive_trigger,
      riddle_type: request.data.riddle_type,
      target_domain: request.data.target_domain,
      difficulty_level: request.data.difficulty_level,
      status: "success",
    };
  });
}

export async function evaluateRiddleAction(
  input: RiddleEvaluationRequest,
): Promise<ActionResult<RiddleEvaluationResponse>> {
  return safeAction(async () => {
    const parsed = RiddleEvaluationRequestSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Invalid riddle answer");
    const data = parsed.data;

    const output = await runModel(
      {
        instructions: RIDDLE_EVALUATOR_INSTRUCTIONS,
        sections: [
          { label: "Riddle", value: data.riddle_text },
          { label: "Correct solution", value: data.solution },
          { label: "User answer", value: data.user_answer },
        ],
        schema: riddleEvaluationOutput,
        toolName: "evaluate_riddle_answer",
        toolDescription: "Return the feedback, the thought redirection, and whether the answer is correct.",
        orderRule: riddleEvaluationOrder,
      },
      EVALUATE_TEMPERATURE,
    );
    return { ...output, status: "success" };
  });
}

/** On-demand hint. Works before any attempt and never reveals the solution. */
export async function riddleHintAction(input: RiddleHintRequest): Promise<ActionResult<RiddleHintResponse>> {
  return safeAction(async () => {
    const parsed = RiddleHintRequestSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Invalid hint request");
    const data = parsed.data;

    const previous = data.previous_hints.map((hint, index) => `${index + 1}. ${hint}`).join("\n");

    const output = await runModel(
      {
        instructions: RIDDLE_HINT_INSTRUCTIONS,
        sections: [
          { label: "Riddle", value: data.riddle_context },
          { label: "Riddle type", value: data.riddle_type },
          { label: "Official solution", value: data.official_solution },
          { label: "Hints already given", value: previous || "None yet." },
        ],
        schema: riddleHintOutput,
        toolName: "write_riddle_hint",
        toolDescription: "Return one hint that nudges the user toward the answer without revealing it.",
      },
      HINT_TEMPERATURE,
      "light",
    );
    return { hint: output.hint, status: "success" };
  });
}
