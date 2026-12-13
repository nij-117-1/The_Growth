// src/features/practice/puzzle/actions/index.ts
/**
 * Server Actions for the Puzzle Generator: generate a puzzle and evaluate an answer.
 * The model runs on the server with the signed-in user's AI settings.
 */
"use server";

import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type StructuredInput } from "@/features/ai/lib/structured";
import { EVALUATOR_INSTRUCTIONS, PUZZLE_INSTRUCTIONS } from "../lib/prompts";
import { puzzleEvaluationOrder, puzzleEvaluationOutput, puzzleOutput } from "../lib/schema";
import {
  PuzzleEvaluationRequestSchema,
  PuzzleFormSchema,
  PuzzleRequestSchema,
  type PuzzleEvaluationRequest,
  type PuzzleEvaluationResponse,
  type PuzzleFormValues,
  type PuzzleRequest,
  type PuzzleResponse,
} from "../types";

const TEMPERATURE = 0.7;

/** One structured call for the signed-in user. Throws a readable error when the model fails. */
async function runModel<S extends z.ZodType>(
  options: Omit<StructuredInput<S>, "client" | "modelName" | "temperature">,
): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({ ...options, client, modelName, temperature: TEMPERATURE });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

export async function generatePuzzleAction(input: PuzzleFormValues): Promise<PuzzleResponse> {
  const form = PuzzleFormSchema.safeParse(input);
  if (!form.success) throw new Error("Invalid puzzle request");

  const payload: PuzzleRequest = {
    field_of_interest: form.data.field_of_interest,
    puzzle_type: form.data.puzzle_type,
    target_domain: form.data.target_domain,
    difficulty_level: form.data.difficulty_level,
  };
  const request = PuzzleRequestSchema.safeParse(payload);
  if (!request.success) throw new Error("Invalid puzzle payload");

  const output = await runModel({
    instructions: PUZZLE_INSTRUCTIONS,
    sections: [
      { label: "Field of interest", value: request.data.field_of_interest },
      { label: "Puzzle type", value: request.data.puzzle_type },
      { label: "Target cognitive domain", value: request.data.target_domain },
      { label: "Difficulty level", value: request.data.difficulty_level },
      { label: "Variety seed", value: String(Math.floor(Math.random() * 1_000_000)) },
    ],
    schema: puzzleOutput,
    toolName: "write_puzzle",
    toolDescription: "Return a new puzzle with its persona, the puzzle text, the solution, and the cognitive trigger.",
  });
  return { ...output, status: "success" };
}

export async function evaluatePuzzleAction(
  input: PuzzleEvaluationRequest,
): Promise<PuzzleEvaluationResponse> {
  const parsed = PuzzleEvaluationRequestSchema.safeParse(input);
  if (!parsed.success) throw new Error("Invalid puzzle answer");
  const data = parsed.data;

  const output = await runModel({
    instructions: EVALUATOR_INSTRUCTIONS,
    sections: [
      { label: "Puzzle", value: data.puzzle_context },
      { label: "Puzzle type", value: data.puzzle_type },
      { label: "Official solution", value: data.official_solution },
      { label: "User response", value: data.user_response },
    ],
    schema: puzzleEvaluationOutput,
    toolName: "evaluate_puzzle_answer",
    toolDescription: "Return the verdict, the accuracy score, the feedback, the hint, and the metacognitive prompt.",
    orderRule: puzzleEvaluationOrder,
  });
  return {
    is_correct: output.is_correct,
    accuracy_score: output.accuracy_score,
    evaluation_feedback: output.evaluation_feedback,
    // The hint is only given for a wrong answer, as the Python service did.
    hint_redirection: output.is_correct ? null : output.hint_redirection,
    metacognitive_prompt: output.metacognitive_prompt,
    status: "success",
  };
}
