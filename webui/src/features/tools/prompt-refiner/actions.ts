"use server";
// Server action for the Prompt Refiner. Ax runs here only. Returns { ok, data } or { ok: false, error }.

import { ax } from "@ax-llm/ax";
import { AiNotConfiguredError, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { toPromptRefinerResult } from "./lib/normalise";
import { promptRefinerSignature } from "./lib/signatures";
import { GOAL_MAX, optionalText, ORIGINAL_MAX, PROMPT_MAX, requireText } from "./lib/validate";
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
    };
    const { llm } = await getLlmForCurrentUser();
    const raw = await ax(promptRefinerSignature).forward(llm, input, {
      modelConfig: { temperature: TEMPERATURE },
    });
    return { ok: true, data: toPromptRefinerResult(raw) };
  } catch (error) {
    if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
    return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
  }
}
