// src/features/learning/pareto-topics/actions.ts
"use server";

import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { z } from "zod";
import type { ActionResult, ParetoFormValues, ParetoList, ParetoResult, ParetoTopic } from "./types";
import { toParetoInput } from "./lib/input";
import { mergeKept } from "./lib/kept";
import { paretoTopicsInstructions, paretoTopicsOrder, paretoTopicsSchema } from "./lib/schema";
import { toParetoResult } from "./lib/normalise";
import { changeParetoListsFor, loadParetoListsFor } from "./lib/store";

const TEMPERATURE = 0.5;
const NO_SUBJECT_ERROR = "Choose a master subject first from the Learning page.";

const formSchema = z.object({ field: z.string(), goal: z.string(), level: z.string(), instructions: z.string() });

const keyOf = (topic: ParetoTopic) => topic.title.trim().toLowerCase();

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

/** Asks the model for the 80/20 topics of a field. Uses the signed-in user's AI settings. */
async function findTopics(values: ParetoFormValues): Promise<ParetoResult> {
  const input = toParetoInput(values);
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const result = await runStructured({
    client,
    modelName,
    instructions: paretoTopicsInstructions,
    sections: [
      { label: "Field", value: input.field },
      { label: "Goal", value: input.goal },
      { label: "Level", value: input.level },
      { label: "Custom instructions", value: input.customInstructions },
    ],
    schema: paretoTopicsSchema,
    toolName: "find_pareto_topics",
    toolDescription: "Return the core 80/20 topics, the areas to skip for now, and a coach note.",
    orderRule: paretoTopicsOrder,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return toParetoResult(result.data);
}

/** The saved lists for the active master subject, newest first. */
export async function loadParetoListsAction(): Promise<ActionResult<ParetoList[]>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    return { ok: true, data: await loadParetoListsFor(identity.username, scope) };
  } catch (error) {
    return failure(error);
  }
}

/** Generates a topic list, saves it, and returns it. */
export async function createParetoListAction(values: ParetoFormValues): Promise<ActionResult<ParetoList>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    if (!scope.activeId) return { ok: false, error: NO_SUBJECT_ERROR };
    const parsed = formSchema.safeParse(values);
    if (!parsed.success) return { ok: false, error: "Check the form and try again." };
    const form = trimForm(parsed.data);
    const result = await findTopics(form);
    const now = new Date().toISOString();
    const list: ParetoList = {
      id: globalThis.crypto.randomUUID(),
      form,
      result,
      createdAt: now,
      updatedAt: now,
      masterSubjectId: scope.activeId,
    };
    await changeParetoListsFor(identity.username, scope, (current) => [list, ...current]);
    return { ok: true, data: list };
  } catch (error) {
    return failure(error);
  }
}

/** Runs the list's own form again and keeps the topics the user ticked. */
export async function findMoreParetoTopicsAction(listId: string): Promise<ActionResult<ParetoList>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const existing = (await loadParetoListsFor(identity.username, scope)).find((item) => item.id === listId);
    if (!existing) return { ok: false, error: "This list was not found." };

    const next = await findTopics(existing.form);
    const updated = await changeParetoListsFor(identity.username, scope, (current) =>
      current.map((item) =>
        item.id === listId
          ? {
              ...item,
              result: { ...next, topics: mergeKept(item.result.topics, next.topics, keyOf) },
              updatedAt: new Date().toISOString(),
            }
          : item,
      ),
    );
    const list = updated.find((item) => item.id === listId);
    if (!list) return { ok: false, error: "This list was not found." };
    return { ok: true, data: list };
  } catch (error) {
    return failure(error);
  }
}

function trimForm(values: ParetoFormValues): ParetoFormValues {
  return {
    field: values.field.trim(),
    goal: values.goal.trim(),
    level: values.level.trim(),
    instructions: values.instructions.trim(),
  };
}

/**
 * Saves the edited details of a list. With findNew, runs the model on the new details and replaces
 * only the topics the learner did not tick. Without it, the topics stay as they are.
 * Nothing is saved if the details are invalid or the model call fails.
 */
export async function saveParetoListDetailsAction(
  listId: string,
  values: ParetoFormValues,
  findNew: boolean,
): Promise<ActionResult<ParetoList>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const form = trimForm(formSchema.parse(values));
    toParetoInput(form); // Checks blank and length limits before any model call or save.
    const existing = (await loadParetoListsFor(identity.username, scope)).find((item) => item.id === listId);
    if (!existing) return { ok: false, error: "This list was not found." };

    const next = findNew ? await findTopics(form) : null;
    const updated = await changeParetoListsFor(identity.username, scope, (current) =>
      current.map((item) =>
        item.id === listId
          ? {
              ...item,
              form,
              // Merged against the saved topics at write time, so ticks made during the model call are kept.
              ...(next ? { result: { ...next, topics: mergeKept(item.result.topics, next.topics, keyOf) } } : {}),
              updatedAt: new Date().toISOString(),
            }
          : item,
      ),
    );
    const list = updated.find((item) => item.id === listId);
    if (!list) return { ok: false, error: "This list was not found." };
    return { ok: true, data: list };
  } catch (error) {
    return failure(error);
  }
}

/** Ticks or unticks one topic and saves at once. */
export async function toggleParetoTopicAction(listId: string, index: number): Promise<ActionResult<ParetoList>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const updated = await changeParetoListsFor(identity.username, scope, (current) =>
      current.map((item) =>
        item.id === listId
          ? {
              ...item,
              result: {
                ...item.result,
                topics: item.result.topics.map((topic, i) => (i === index ? { ...topic, kept: !topic.kept } : topic)),
              },
              updatedAt: new Date().toISOString(),
            }
          : item,
      ),
    );
    const list = updated.find((item) => item.id === listId);
    if (!list) return { ok: false, error: "This list was not found." };
    return { ok: true, data: list };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteParetoListAction(listId: string): Promise<ActionResult<true>> {
  try {
    const identity = await getCurrentIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    const holder: { found?: boolean } = {};
    await changeParetoListsFor(identity.username, scope, (current) => {
      holder.found = current.some((item) => item.id === listId);
      return current.filter((item) => item.id !== listId);
    });
    if (!holder.found) return { ok: false, error: "This list was not found." };
    return { ok: true, data: true };
  } catch (error) {
    return failure(error);
  }
}
