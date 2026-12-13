"use server";
// Server actions for the Confidence Builder. The model runs here only. Every action returns { ok, data } or { ok: false, error }.

import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { CONFIDENCE_DEFAULTS } from "./options";
import { dropRound, finishRound, markDone, rateAfter, rateBefore, setReflection, startRound } from "./lib/log";
import { toConfidenceForm, toConfidenceTask, toConfidenceTaskResult } from "./lib/normalise";
import { CONFIDENCE_INSTRUCTIONS, confidenceTaskSchema } from "./lib/schema";
import { changeLog, changeSets, loadLog, loadSets } from "./lib/store";
import { INSTRUCTIONS_MAX, isFocus, isRating, REFLECTION_MAX, requireText, SITUATION_MAX } from "./lib/validate";
import type {
  ActionResult,
  ConfidenceFocus,
  ConfidenceFormValues,
  ConfidenceLog,
  ConfidenceSet,
  ConfidenceTask,
  ConfidenceTaskResult,
  Rating,
} from "./types";

const TEMPERATURE = 0.6;

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

function newId(): string {
  return globalThis.crypto.randomUUID();
}

function reflectionOf(value: unknown): string {
  return typeof value === "string" ? value.slice(0, REFLECTION_MAX) : "";
}

/** Same input rules as the RN generator: blank optional fields are sent as "None". */
async function generateTasks(form: ConfidenceFormValues): Promise<ConfidenceTaskResult> {
  const situation = form.situation.trim();
  const instructions = form.instructions.trim();
  const input = {
    focusArea: form.focus,
    situation: situation === "" ? "None" : requireText(situation, "Situation", SITUATION_MAX),
    comfortLevel: form.comfort,
    customInstructions: instructions === "" ? "None" : requireText(instructions, "Instructions", INSTRUCTIONS_MAX),
  };
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: CONFIDENCE_INSTRUCTIONS,
    sections: [
      { label: "Focus area", value: input.focusArea },
      { label: "Upcoming situation", value: input.situation },
      { label: "Comfort level", value: input.comfortLevel },
      { label: "Custom instructions", value: input.customInstructions },
    ],
    schema: confidenceTaskSchema,
    toolName: "return_confidence_tasks",
    toolDescription: "Return the confidence tasks and the coach note.",
    temperature: TEMPERATURE,
  });
  // Thrown errors are caught by each action's try/catch and returned as { ok: false, error }.
  if (!result.ok) throw new Error(result.error);
  return toConfidenceTaskResult(result.data);
}

export async function listConfidenceSetsAction(): Promise<ActionResult<ConfidenceSet[]>> {
  try {
    const identity = await getCurrentIdentity();
    const sets = await loadSets(identity.username);
    return { ok: true, data: sets.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) };
  } catch (error) {
    return failure(error);
  }
}

export async function getConfidenceSetAction(id: string): Promise<ActionResult<ConfidenceSet | null>> {
  try {
    const identity = await getCurrentIdentity();
    const set = (await loadSets(identity.username)).find((item) => item.id === id) ?? null;
    return { ok: true, data: set };
  } catch (error) {
    return failure(error);
  }
}

/** Generates a new set of tasks. The set is saved only when the tasks come back. */
export async function createConfidenceSetAction(values: ConfidenceFormValues): Promise<ActionResult<ConfidenceSet>> {
  try {
    const form = toConfidenceForm(values, CONFIDENCE_DEFAULTS);
    const identity = await getCurrentIdentity();
    const result = await generateTasks(form);
    const now = new Date().toISOString();
    const set: ConfidenceSet = { id: newId(), form, result, createdAt: now, updatedAt: now };
    await changeSets(identity.username, (sets) => [set, ...sets]);
    return { ok: true, data: set };
  } catch (error) {
    return failure(error);
  }
}

/** Creates more tasks for an existing set, reusing the form the set was made from. */
export async function regenerateConfidenceSetAction(id: string): Promise<ActionResult<ConfidenceSet>> {
  try {
    const identity = await getCurrentIdentity();
    const current = (await loadSets(identity.username)).find((item) => item.id === id);
    if (!current) return { ok: false, error: "This task set no longer exists." };
    const result = await generateTasks(current.form);
    const next: ConfidenceSet = { ...current, result, updatedAt: new Date().toISOString() };
    await changeSets(identity.username, (sets) => sets.map((set) => (set.id === id ? next : set)));
    return { ok: true, data: next };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteConfidenceSetAction(id: string): Promise<ActionResult<null>> {
  try {
    const identity = await getCurrentIdentity();
    await changeSets(identity.username, (sets) => sets.filter((set) => set.id !== id));
    return { ok: true, data: null };
  } catch (error) {
    return failure(error);
  }
}

export async function loadConfidenceLogAction(): Promise<ActionResult<ConfidenceLog>> {
  try {
    const identity = await getCurrentIdentity();
    return { ok: true, data: await loadLog(identity.username) };
  } catch (error) {
    return failure(error);
  }
}

/** Starts a task. Does nothing if another round is already in progress. */
export async function startConfidenceRoundAction(task: ConfidenceTask, focus: ConfidenceFocus): Promise<ActionResult<ConfidenceLog>> {
  try {
    const safeTask = toConfidenceTask(task);
    if (safeTask.title === "") return { ok: false, error: "This task is not valid." };
    if (!isFocus(focus)) return { ok: false, error: "Choose a focus area first." };
    const identity = await getCurrentIdentity();
    const now = new Date().toISOString();
    const next = await changeLog(identity.username, (prev) =>
      prev.active ? prev : startRound(prev, safeTask, focus, now),
    );
    return { ok: true, data: next };
  } catch (error) {
    return failure(error);
  }
}

/** Records a rating. The first one is "before", the second, after the task, is "after". */
export async function rateConfidenceRoundAction(rating: Rating): Promise<ActionResult<ConfidenceLog>> {
  try {
    if (!isRating(rating)) return { ok: false, error: "Choose a rating from 1 to 5." };
    const identity = await getCurrentIdentity();
    const next = await changeLog(identity.username, (prev) =>
      prev.active && prev.active.before === null ? rateBefore(prev, rating) : rateAfter(prev, rating),
    );
    return { ok: true, data: next };
  } catch (error) {
    return failure(error);
  }
}

export async function markConfidenceRoundDoneAction(): Promise<ActionResult<ConfidenceLog>> {
  try {
    const identity = await getCurrentIdentity();
    const doneAt = new Date().toISOString();
    const next = await changeLog(identity.username, (prev) => markDone(prev, doneAt));
    return { ok: true, data: next };
  } catch (error) {
    return failure(error);
  }
}

/** Saves the finished round to the history. An optional reflection is stored first. */
export async function saveConfidenceRoundAction(reflection?: string): Promise<ActionResult<ConfidenceLog>> {
  try {
    const identity = await getCurrentIdentity();
    const text = typeof reflection === "string" ? reflectionOf(reflection) : null;
    const completedAt = new Date().toISOString();
    const id = newId();
    const next = await changeLog(identity.username, (prev) => {
      const withText = text === null ? prev : setReflection(prev, text);
      return finishRound(withText, id, completedAt);
    });
    return { ok: true, data: next };
  } catch (error) {
    return failure(error);
  }
}

export async function dropConfidenceRoundAction(): Promise<ActionResult<ConfidenceLog>> {
  try {
    const identity = await getCurrentIdentity();
    const next = await changeLog(identity.username, (prev) => dropRound(prev));
    return { ok: true, data: next };
  } catch (error) {
    return failure(error);
  }
}
