// src/features/linguistic/language-tester/lib/generate.ts
/**
 * Server-only generation for the Language Tester. Replaces the Python DSPy service.
 * Each call is one forced tool call through runStructured, so the output is validated
 * with zod and the reasoning fields come before the scores and verdicts.
 */
import "server-only";
import type { z } from "zod";
import { unstable_rethrow } from "next/navigation";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import type { ModelTier } from "@/features/ai/types";
import { runStructured, type OrderRule } from "@/features/ai/lib/structured";
import type { ActionResult } from "../types";

const DEFAULT_TEMPERATURE = 0.7;

export interface GenerateOptions<S extends z.ZodType> {
  instructions: string;
  sections: { label: string; value: string | undefined | null }[];
  schema: S;
  toolName: string;
  toolDescription: string;
  orderRule?: OrderRule;
  temperature?: number;
  /** Which of the user's models to use. Defaults to complex. */
  tier?: ModelTier;
}

/** Runs one generation and returns its validated data. Throws a readable error for the form to show. */
export async function generateTester<S extends z.ZodType>(options: GenerateOptions<S>): Promise<z.output<S>> {
  const { tier, ...request } = options;
  const { client, modelName } = await getLlmForCurrentUser({ tier });
  const result = await runStructured({
    ...request,
    client,
    modelName,
    temperature: options.temperature ?? DEFAULT_TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

/** Runs an action body and returns its error as data, so the message reaches the browser. */
export async function asResult<T>(run: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, error: error instanceof Error ? error.message : "Something went wrong. Please try again." };
  }
}
