// src/features/linguistic/language-tester/lib/generate.ts
/**
 * Server-only generation for the Language Tester. Replaces the Python DSPy service.
 * Each call is one forced tool call through runStructured, so the output is validated
 * with zod and the reasoning fields come before the scores and verdicts.
 */
import "server-only";
import type { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type OrderRule } from "@/features/ai/lib/structured";

const DEFAULT_TEMPERATURE = 0.7;

export interface GenerateOptions<S extends z.ZodType> {
  instructions: string;
  sections: { label: string; value: string | undefined | null }[];
  schema: S;
  toolName: string;
  toolDescription: string;
  orderRule?: OrderRule;
  temperature?: number;
}

/** Runs one generation and returns its validated data. Throws a readable error for the form to show. */
export async function generateTester<S extends z.ZodType>(options: GenerateOptions<S>): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    ...options,
    client,
    modelName,
    temperature: options.temperature ?? DEFAULT_TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
