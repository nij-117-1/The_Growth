// src/features/learning/topic-suggestions/actions.ts
"use server";

import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import type { ActionResult, AppendTopicsResult, SavedTopic, TopicFormValues, TopicRecommendation } from "./types";
import { buildTopicInput } from "./lib/input";
import { normalizeRecommendations } from "./lib/normalize";
import { appendTopics, clearDone, listHistory, removeTopic, toggleTopic, updateReason } from "./lib/topics";
import { topicSuggestionInstructions, topicSuggestionSchema } from "./lib/schema";
import { changeTopicsFor, loadTopicsFor } from "./lib/store";
import { TOPIC_LIMITS } from "./options";

const TEMPERATURE = 0.7;
const NO_SUBJECT_ERROR = "Choose a master subject first from the Learning page.";

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

/** The saved topics for the active master subject. */
export async function loadTopicsAction(): Promise<ActionResult<SavedTopic[]>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    return { ok: true, data: await loadTopicsFor(identity.username, scope) };
  } catch (error) {
    return failure(error);
  }
}

/** Suggests new topics. Topics already on the saved list are passed to the model so they are not repeated. */
export async function suggestTopicsAction(values: TopicFormValues): Promise<ActionResult<TopicRecommendation[]>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const list = await loadTopicsFor(identity.username, scope);
    const input = buildTopicInput(values, listHistory(list), globalThis.crypto.randomUUID());

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: topicSuggestionInstructions,
      sections: [
        { label: "Broader topic", value: input.broaderTopic },
        { label: "Specific interest", value: input.specificInterest },
        { label: "Background knowledge", value: input.learnedBefore },
        { label: "Previous suggestions", value: input.previousSuggestions },
        { label: "Custom user input", value: input.customUserInput },
        { label: "Topic level", value: input.topicLevel },
        { label: "Seed", value: input.seedUuid },
      ],
      schema: topicSuggestionSchema,
      toolName: "suggest_topics",
      toolDescription: "Return 2 to 3 new topic recommendations, each with a reason.",
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    return { ok: true, data: normalizeRecommendations(result.data) };
  } catch (error) {
    return failure(error);
  }
}

/** Adds the ticked suggestions to the saved list. Names already on the list are skipped. */
export async function keepTopicsAction(picks: TopicRecommendation[]): Promise<ActionResult<AppendTopicsResult>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    if (!scope.activeId) return { ok: false, error: NO_SUBJECT_ERROR };
    const ctx = { now: new Date().toISOString(), newId: () => globalThis.crypto.randomUUID() };
    const holder: { outcome?: AppendTopicsResult } = {};
    await changeTopicsFor(identity.username, scope, (current) => {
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
    const scope = await getMasterSubjectScope(identity.username);
    const data = await changeTopicsFor(identity.username, scope, (current) => toggleTopic(current, id));
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}

export async function removeTopicAction(id: string): Promise<ActionResult<SavedTopic[]>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const data = await changeTopicsFor(identity.username, scope, (current) => removeTopic(current, id));
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}

/** Replaces the reason of a saved topic. An empty reason is allowed. */
export async function editTopicReasonAction(id: string, reason: string): Promise<ActionResult<SavedTopic[]>> {
  try {
    const text = reason.trim();
    if (text.length > TOPIC_LIMITS.reason) {
      return { ok: false, error: `Keep the reason under ${TOPIC_LIMITS.reason} characters.` };
    }
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const data = await changeTopicsFor(identity.username, scope, (current) => updateReason(current, id, text));
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}

/** Removes every ticked topic from the active subject's list. */
export async function clearDoneAction(): Promise<ActionResult<SavedTopic[]>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const data = await changeTopicsFor(identity.username, scope, clearDone);
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}
