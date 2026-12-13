// src/features/learning/topic-suggestions/actions.ts
"use server";

import { ax } from "@ax-llm/ax";
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import type { ActionResult, AppendTopicsResult, SavedTopic, TopicFormValues, TopicRecommendation } from "./types";
import { buildTopicInput } from "./lib/input";
import { normalizeRecommendations } from "./lib/normalize";
import { appendTopics, listHistory, removeTopic, toggleTopic } from "./lib/topics";
import { topicSuggestionSignature } from "./lib/signature";
import { changeTopicsFor, loadTopicsFor } from "./lib/store";

const TEMPERATURE = 0.7;

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

/** Suggests new topics. Topics already on the saved list are passed to the model so they are not repeated. */
export async function suggestTopicsAction(values: TopicFormValues): Promise<ActionResult<TopicRecommendation[]>> {
  try {
    const identity = await getCurrentIdentity();
    const list = await loadTopicsFor(identity.username);
    const input = buildTopicInput(values, listHistory(list), globalThis.crypto.randomUUID());

    const { llm } = await getLlmForCurrentUser();
    const result = await ax(topicSuggestionSignature).forward(llm, input, {
      modelConfig: { temperature: TEMPERATURE },
    });
    return { ok: true, data: normalizeRecommendations(result) };
  } catch (error) {
    return failure(error);
  }
}

/** Adds the ticked suggestions to the saved list. Names already on the list are skipped. */
export async function keepTopicsAction(picks: TopicRecommendation[]): Promise<ActionResult<AppendTopicsResult>> {
  try {
    const identity = await getCurrentIdentity();
    const ctx = { now: new Date().toISOString(), newId: () => globalThis.crypto.randomUUID() };
    const holder: { outcome?: AppendTopicsResult } = {};
    await changeTopicsFor(identity.username, (current) => {
      const next = appendTopics(current, picks, ctx);
      holder.outcome = next;
      return next.topics;
    });
    if (!holder.outcome) throw new Error("Could not add the topics. Please try again.");
    return { ok: true, data: holder.outcome };
  } catch (error) {
    return failure(error);
  }
}

export async function toggleTopicAction(id: string): Promise<ActionResult<SavedTopic[]>> {
  try {
    const identity = await getCurrentIdentity();
    const data = await changeTopicsFor(identity.username, (current) => toggleTopic(current, id));
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}

export async function removeTopicAction(id: string): Promise<ActionResult<SavedTopic[]>> {
  try {
    const identity = await getCurrentIdentity();
    const data = await changeTopicsFor(identity.username, (current) => removeTopic(current, id));
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}
