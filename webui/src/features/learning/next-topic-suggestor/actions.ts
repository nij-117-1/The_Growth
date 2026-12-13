// src/features/learning/next-topic-suggestor/actions.ts
"use server";

import { ax } from "@ax-llm/ax";
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import type { ActionResult, NextTopicFormValues, NextTopicResult } from "./types";
import { buildNextTopicInput } from "./lib/input";
import { normalizeRecommendations } from "./lib/normalize";
import { nextTopicSignature } from "./lib/signature";

const TEMPERATURE = 0.7;

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

/** Recommends the next topics to study, using the signed-in user's AI settings. */
export async function suggestNextTopicsAction(values: NextTopicFormValues): Promise<ActionResult<NextTopicResult>> {
  try {
    await getCurrentIdentity();
    const input = buildNextTopicInput(values, globalThis.crypto.randomUUID());
    const { llm } = await getLlmForCurrentUser();
    const result = await ax(nextTopicSignature).forward(llm, input, { modelConfig: { temperature: TEMPERATURE } });
    return { ok: true, data: normalizeRecommendations(result) };
  } catch (error) {
    return failure(error);
  }
}
