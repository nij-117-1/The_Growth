// src/features/learning/explainer/actions/explain.ts
/**
 * Server Action for the Explain tool (was POST /learning/explainer/explain).
 * Validates the request, asks the signed-in user's model, and returns the explanation.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { EXPLAIN_INSTRUCTIONS } from "../lib/prompts";
import { explainOutput } from "../lib/schemas";
import { parseInput, runExplainerStep, toActionResult } from "../lib/run";
import type { ActionResult } from "../lib/result";
import { ExplainRequest, ExplainRequestSchema, ExplainResponse } from "../types";

export async function explainAction(input: ExplainRequest): Promise<ActionResult<ExplainResponse>> {
  return toActionResult(async () => {
    const payload = parseInput(ExplainRequestSchema, input, "Invalid explanation request");
    const llm = await getLlmForCurrentUser({ tier: "light" });
    return runExplainerStep(llm, {
      instructions: EXPLAIN_INSTRUCTIONS,
      sections: [
        { label: "Topic", value: payload.topic },
        { label: "Expertise level", value: payload.expertise_level },
        { label: "Context", value: payload.context },
        ...(payload.follow_up
          ? [
              { label: "Earlier explanation", value: payload.previous },
              { label: "Follow-up question", value: payload.follow_up },
            ]
          : []),
      ],
      schema: explainOutput,
      toolName: "return_explanation",
      toolDescription: "Return the explanation and a one-sentence key takeaway.",
    });
  });
}
