"use server";
// Server action for the Prompt Refiner. The model runs here only. Returns { ok, data } or { ok: false, error }.

import { AiNotConfiguredError, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { toPromptRefinerResult } from "./lib/normalise";
import { PROMPT_REFINER_INSTRUCTIONS, promptRefinerSchema } from "./lib/schema";
import { DETAILS_MAX, GOAL_MAX, optionalText, ORIGINAL_MAX, PROMPT_MAX, requireText } from "./lib/validate";
import type { ActionResult, PromptRefinerFormValues, PromptRefinerResult } from "./types";

const TEMPERATURE = 0.4;

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export async function refinePromptAction(values: PromptRefinerFormValues): Promise<ActionResult<PromptRefinerResult>> {
  try {
    const input = {
      originalPrompt: requireText(asText(values?.originalPrompt), "Prompt", ORIGINAL_MAX),
      goal: optionalText(asText(values?.goal), GOAL_MAX) ?? "None",
      constraints: optionalText(asText(values?.constraints), PROMPT_MAX) ?? "None",
      details: optionalText(asText(values?.details), DETAILS_MAX) ?? "None",
    };
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: PROMPT_REFINER_INSTRUCTIONS,
      sections: [
        { label: "Original prompt", value: input.originalPrompt },
        { label: "Goal", value: input.goal },
        { label: "Constraints", value: input.constraints },
        { label: "Answers", value: input.details },
      ],
      schema: promptRefinerSchema,
      toolName: "return_refined_prompt",
      toolDescription: "Return the refined prompt, the changes made, and any clarifying questions.",
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    return { ok: true, data: toPromptRefinerResult(result.data) };
  } catch (error) {
    if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
    return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
  }
}
