// src/features/practice/bias-inoculator/actions/generate.ts
/**
 * Server Action for the Cognitive Bias Inoculator: generates a System 1 vs System 2 training
 * scenario for a cognitive bias. Ported from Backend/practice/bias_inoculator (DSPy signature
 * CognitiveBiasInoculator, temperature 0.7, one call per request).
 */
"use server";

import type { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { biasScenarioOutput } from "../lib/schema";
import {
  BiasFormSchema,
  BiasRequestSchema,
  BiasResponseSchema,
  targetBiases,
  type BiasFormValues,
  type BiasRequest,
  type BiasResponse,
  type TargetBias,
} from "../types";

const TEMPERATURE = 0.7;

/** The Python DSPy docstring, plus one rule: the person answers before the bias is revealed. */
const INSTRUCTIONS = `Simulates a 'System 1 vs System 2' training session.
Triggers a bias in the user, waits for their response, and then explains the logic.
The person reads only scenario_setup before answering, so it must not name the bias or hint at the answer.`;

function parse<T>(schema: z.ZodType<T>, value: unknown, label: string): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    throw new UserFacingError(`${label}: ${parsed.error.issues.map((issue) => issue.message).join(", ")}`);
  }
  return parsed.data;
}

export async function generateBiasScenarioAction(input: BiasFormValues): Promise<ActionResult<BiasResponse>> {
  return safeAction(async () => {
    const form = parse(BiasFormSchema, input, "Invalid bias scenario request");

    const payload: BiasRequest = { user_interest: form.user_interest };
    if (form.target_bias !== "random") {
      payload.target_bias = form.target_bias as TargetBias;
    }
    const request = parse(BiasRequestSchema, payload, "Invalid bias payload");

    // Python picked a bias at random when none was given. Same behaviour here.
    const targetBias: TargetBias =
      request.target_bias ?? targetBiases[Math.floor(Math.random() * targetBiases.length)];

    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      temperature: TEMPERATURE,
      instructions: INSTRUCTIONS,
      sections: [
        // No conversation history is sent by the webui, so the Python "New session." text is used.
        { label: "Previous scenarios or user reactions", value: "New session." },
        { label: "Target bias", value: targetBias },
        { label: "User's field of interest", value: request.user_interest },
      ],
      schema: biasScenarioOutput,
      toolName: "return_bias_scenario",
      toolDescription: "Return the scenario, the intuitive trap, the rational analysis and the real-world tip.",
    });
    if (!result.ok) throw new UserFacingError(result.error);

    return parse(
      BiasResponseSchema,
      { target_bias: targetBias, ...result.data, status: "success" },
      "Invalid bias scenario response",
    );
  });
}
