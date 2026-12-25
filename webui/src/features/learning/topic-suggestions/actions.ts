// src/features/learning/topic-suggestions/actions.ts
"use server";

import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { z } from "zod";
import type { ActionResult, AppendTopicsResult, SavedTopic, TopicFormValues, TopicRecommendation } from "./types";
import { buildTopicInput } from "./lib/input";
import { normalizeRecommendations } from "./lib/normalize";
import { appendTopics, clearDone, keyOf, listHistory, removeTopic, toggleTopic, updateReason } from "./lib/topics";
import { topicSuggestionInstructions, topicSuggestionSchema } from "./lib/schema";
import { changeTopicsFor, loadTopicsFor } from "./lib/store";
import { HISTORY_LIMIT, TOPIC_LEVELS, TOPIC_LIMITS } from "./options";

const TEMPERATURE = 0.7;
const NO_SUBJECT_ERROR = "Choose a master subject first from the Learning page.";

const formSchema = z.object({
  broaderTopic: z.string(),
  specificInterest: z.string(),
  learnedBefore: z.string(),
  customUserInput: z.string(),
  topicLevel: z.enum(TOPIC_LEVELS),
});
const picksSchema = z
  .array(z.object({ topicName: z.string().trim().min(1).max(200), reason: z.string().max(2000) }))
  .min(1)
  .max(50);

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

/**
 * Suggests new topics. Topics already on the saved list, and the ones on screen (`shown`), are passed
 * to the model so they are not repeated.
 */
export async function suggestTopicsAction(
  values: TopicFormValues,
  shown: string[] = [],
): Promise<ActionResult<TopicRecommendation[]>> {
  try {
    const form = formSchema.safeParse(values);
    const onScreen = z.array(z.string().max(300)).max(20).safeParse(shown);
    if (!form.success || !onScreen.success) return { ok: false, error: "Check the form and try again." };
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const list = await loadTopicsFor(identity.username, scope);
    const history = [listHistory(list), ...onScreen.data].filter(Boolean).join("\n").slice(-HISTORY_LIMIT);
    const input = buildTopicInput(form.data, history, globalThis.crypto.randomUUID());

    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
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
    const saved = new Set(list.map((topic) => keyOf(topic.topicName)));
    return { ok: true, data: normalizeRecommendations(result.data).filter((topic) => !saved.has(keyOf(topic.topicName))) };
  } catch (error) {
    return failure(error);
  }
}

/** Adds suggestions to the saved list. Names already on the list are skipped. */
export async function keepTopicsAction(picks: TopicRecommendation[]): Promise<ActionResult<AppendTopicsResult>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    if (!scope.activeId) return { ok: false, error: NO_SUBJECT_ERROR };
    const parsed = picksSchema.safeParse(picks);
    if (!parsed.success) return { ok: false, error: "Those topics could not be added." };
    const ctx = { now: new Date().toISOString(), newId: () => globalThis.crypto.randomUUID() };
    const holder: { outcome?: AppendTopicsResult } = {};
    await changeTopicsFor(identity.username, scope, (current) => {
      const next = appendTopics(current, parsed.data, ctx);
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
