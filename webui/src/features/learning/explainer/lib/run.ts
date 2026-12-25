// src/features/learning/explainer/lib/run.ts
/**
 * Server-only helpers shared by the Explainer actions and the orchestrate stream.
 * parseInput validates an action's input and throws a readable error.
 * runExplainerStep makes one forced-tool call through the shared runStructured helper.
 */
import "server-only";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { ResolvedAi } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { type OrderRule } from "@/features/ai/lib/structured";
import type { ActionResult } from "./result";

const EXPLAINER_TEMPERATURE = 0.4;

/** The client and model for the signed-in user (from getLlmForCurrentUser). */
export type ExplainerLlm = Pick<ResolvedAi, "client" | "modelName">;

export interface ExplainerStep<S extends z.ZodType> {
  instructions: string;
  sections: { label: string; value: string | undefined | null }[];
  schema: S;
  toolName: string;
  toolDescription: string;
  orderRule?: OrderRule;
}

/** Validates input with a zod schema. Throws "<label>: <reason>" on failure. */
export function parseInput<S extends z.ZodType>(schema: S, input: unknown, label: string): z.output<S> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`${label}: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`);
  }
  return parsed.data;
}

/** Runs one generation step. Throws a readable error for the caller or stream to report. */
export async function runExplainerStep<S extends z.ZodType>(
  llm: ExplainerLlm,
  step: ExplainerStep<S>,
): Promise<z.output<S>> {
  const result = await runStructured({
    client: llm.client,
    modelName: llm.modelName,
    temperature: EXPLAINER_TEMPERATURE,
    ...step,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

/** Runs an action body and returns its error as a plain message. Redirects still pass through. */
export async function toActionResult<T>(body: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await body() };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[explainer] action failed:", error);
    return { ok: false, error: error instanceof Error ? error.message : "Something went wrong. Please try again." };
  }
}
