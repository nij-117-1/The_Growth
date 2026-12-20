// src/features/practice/joke-coach/lib/generate.ts
/**
 * Server-only generation wrapper for the Joke Coach. Resolves the signed-in user's model and makes
 * one structured call through runStructured (llm-tool-response pattern). Errors are thrown so the
 * calling action surfaces a readable message.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type OrderRule } from "@/features/ai/lib/structured";

export interface GenerateOptions<S extends z.ZodType> {
  instructions: string;
  sections: readonly { label: string; value: string | undefined | null }[];
  schema: S;
  toolName: string;
  toolDescription: string;
  temperature: number;
  orderRule?: OrderRule;
}

export async function generate<S extends z.ZodType>(options: GenerateOptions<S>): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser();
  // Jokes are written from the request alone. The learner's master subject would steer them off-topic.
  const result = await runStructured({ client, modelName, masterSubject: null, ...options });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
