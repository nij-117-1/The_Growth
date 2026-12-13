// src/features/linguistic/simulator/lib/generate.ts
/**
 * Server-only generation for the Simulator. Replaces the Python DSPy service. Each call is one
 * forced tool call through runStructured, so the output is validated with zod.
 */
import "server-only";
import type { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";

const DEFAULT_TEMPERATURE = 0.8;

export interface SimulatorCall<S extends z.ZodType> {
  instructions: string;
  sections: { label: string; value: string | undefined | null }[];
  schema: S;
  toolName: string;
  toolDescription: string;
  temperature?: number;
}

/** Runs one simulator call and returns its validated data. Throws a readable error on failure. */
export async function generateSimulator<S extends z.ZodType>(call: SimulatorCall<S>): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    ...call,
    client,
    modelName,
    temperature: call.temperature ?? DEFAULT_TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
