// src/features/practice/joke-coach/lib/generate.ts
/**
 * Server-only generation wrapper for the Joke Coach. Resolves the signed-in user's model and makes
 * one structured call through runStructured (llm-tool-response pattern). Errors are thrown so the
 * calling action surfaces a readable message.
 */
import "server-only";
import { UserFacingError } from "@/lib/action-result";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import type { ModelTier } from "@/features/ai/types";
import { runStructured, type OrderRule } from "@/features/ai/lib/structured";

export interface GenerateOptions<S extends z.ZodType> {
  instructions: string;
  sections: readonly { label: string; value: string | undefined | null }[];
  schema: S;
  toolName: string;
  toolDescription: string;
  temperature: number;
  orderRule?: OrderRule;
  /** Which of the user's models to use. Defaults to complex. */
  tier?: ModelTier;
}

export async function generate<S extends z.ZodType>(options: GenerateOptions<S>): Promise<z.output<S>> {
  const { tier, ...request } = options;
  const { client, modelName } = await getLlmForCurrentUser({ tier });
  // Jokes are written from the request alone. The learner's master subject would steer them off-topic.
  const result = await runStructured({ client, modelName, masterSubject: null, ...request });
  if (!result.ok) throw new UserFacingError(result.error);
  return result.data;
}
