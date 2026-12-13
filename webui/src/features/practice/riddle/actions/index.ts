// src/features/practice/riddle/actions/index.ts
/**
 * Server Actions for the Riddle Generator: generate a riddle and evaluate an answer.
 * The model runs on the server with the signed-in user's AI settings.
 */
"use server";

import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type StructuredInput } from "@/features/ai/lib/structured";
import { RIDDLE_EVALUATOR_INSTRUCTIONS, RIDDLE_INSTRUCTIONS } from "../lib/prompts";
import { riddleEvaluationOrder, riddleEvaluationOutput, riddleOutput } from "../lib/schema";
import {
  RiddleEvaluationRequestSchema,
  RiddleFormSchema,
  RiddleRequestSchema,
  type RiddleEvaluationRequest,
  type RiddleEvaluationResponse,
  type RiddleFormValues,
  type RiddleRequest,
  type RiddleResponse,
} from "../types";

const GENERATE_TEMPERATURE = 0.7;
const EVALUATE_TEMPERATURE = 0.2;

/** One structured call for the signed-in user. Throws a readable error when the model fails. */
async function runModel<S extends z.ZodType>(
  options: Omit<StructuredInput<S>, "client" | "modelName" | "temperature">,
  temperature: number,
): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({ ...options, client, modelName, temperature });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

export async function generateRiddleAction(input: RiddleFormValues): Promise<RiddleResponse> {
  const form = RiddleFormSchema.safeParse(input);
  if (!form.success) throw new Error("Invalid riddle request");

  const payload: RiddleRequest = {
    field_of_interest: form.data.field_of_interest,
    target_domain: form.data.target_domain,
    difficulty_level: form.data.difficulty_level,
  };
  const request = RiddleRequestSchema.safeParse(payload);
  if (!request.success) throw new Error("Invalid riddle payload");

  const output = await runModel(
    {
      instructions: RIDDLE_INSTRUCTIONS,
      sections: [
        { label: "Field of interest", value: request.data.field_of_interest },
        { label: "Target cognitive domain", value: request.data.target_domain },
        { label: "Difficulty level", value: request.data.difficulty_level },
        { label: "Variety seed", value: String(Math.floor(Math.random() * 1_000_000)) },
      ],
      schema: riddleOutput,
      toolName: "write_riddle",
      toolDescription: "Return a new riddle with its solution and the cognitive trigger it trains.",
    },
    GENERATE_TEMPERATURE,
  );
  return { ...output, status: "success" };
}

export async function evaluateRiddleAction(input: RiddleEvaluationRequest): Promise<RiddleEvaluationResponse> {
  const parsed = RiddleEvaluationRequestSchema.safeParse(input);
  if (!parsed.success) throw new Error("Invalid riddle answer");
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
}
