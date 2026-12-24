// src/features/learning/explainer/actions/feynman.ts
/**
 * Server Action for the Feynman simplifier (was POST /learning/explainer/feynman).
 * Validates the request, asks the signed-in user's model, and returns a child-friendly explanation.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { FEYNMAN_INSTRUCTIONS } from "../lib/prompts";
import { feynmanOutput } from "../lib/schemas";
import { parseInput, runExplainerStep, toActionResult } from "../lib/run";
import type { ActionResult } from "../lib/result";
import { FeynmanRequest, FeynmanRequestSchema, FeynmanResponse } from "../types";

export async function feynmanAction(input: FeynmanRequest): Promise<ActionResult<FeynmanResponse>> {
  return toActionResult(async () => {
    const payload = parseInput(FeynmanRequestSchema, input, "Invalid feynman request");
    const llm = await getLlmForCurrentUser({ tier: "light" });
    return runExplainerStep(llm, {
      instructions: FEYNMAN_INSTRUCTIONS,
      sections: [
        { label: "Complex topic", value: payload.complex_topic },
        { label: "Target age", value: String(payload.target_age) },
      ],
      schema: feynmanOutput,
      toolName: "return_simplification",
      toolDescription: "Return the simple explanation, the metaphors used, and a fun analogy.",
    });
  });
}
