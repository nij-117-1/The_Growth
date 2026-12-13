// src/features/learning/next-topic-suggestor/actions.ts
"use server";

import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import type { ActionResult, NextTopicFormValues, NextTopicResult } from "./types";
import { buildNextTopicInput } from "./lib/input";
import { normalizeRecommendations } from "./lib/normalize";
import { nextTopicInstructions, nextTopicSchema } from "./lib/schema";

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
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: nextTopicInstructions,
      sections: [
        { label: "Broader topic", value: input.broaderTopic },
        { label: "Specific interest", value: input.specificInterest },
        { label: "Background knowledge", value: input.learnedBefore },
        { label: "Previous suggestions", value: input.previousSuggestions },
        { label: "Custom request", value: input.customUserInput },
        { label: "Topic level", value: input.topicLevel },
        { label: "Seed", value: input.seedUuid },
      ],
      schema: nextTopicSchema,
      toolName: "suggest_next_topics",
      toolDescription: "Return the recommended next topics, in order, each with a reason.",
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    return { ok: true, data: normalizeRecommendations(result.data) };
  } catch (error) {
    return failure(error);
  }
}
