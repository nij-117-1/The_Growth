"use server";
// Server actions for the Confidence Builder. The model runs here only. Every action returns { ok, data } or { ok: false, error }.

import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { CONFIDENCE_DEFAULTS, focusLabelOf, pickRandomFocus, RANDOM_FOCUS } from "./options";
import {
  dropRound,
  editEntryReflection,
  finishRound,
  markDone,
  planRound,
  rateAfter,
  rateBefore,
  removeEntry,
  setReflection,
  startRound,
} from "./lib/log";
import { toConfidenceForm, toConfidenceTask, toConfidenceTaskResult } from "./lib/normalise";
import { CONFIDENCE_INSTRUCTIONS, confidenceTaskSchema } from "./lib/schema";
import { changeLog, changeSets, loadLog, loadSets } from "./lib/store";
import {
  FOCUS_MAX,
  INSTRUCTIONS_MAX,
  isDay,
  isFocus,
  isRating,
  REFLECTION_MAX,
  requireText,
  SITUATION_MAX,
} from "./lib/validate";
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
async function generateTasks(form: ConfidenceFormValues, avoid: string[] = []): Promise<ConfidenceTaskResult> {
  const situation = form.situation.trim();
  const instructions = form.instructions.trim();
  const input = {
    focusArea: requireText(focusLabelOf(form.focus), "Focus area", FOCUS_MAX),
    situation: situation === "" ? "None" : requireText(situation, "Situation", SITUATION_MAX),
    comfortLevel: form.comfort,
    customInstructions: instructions === "" ? "None" : requireText(instructions, "Instructions", INSTRUCTIONS_MAX),
  };
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const result = await runStructured({
    client,
    modelName,
    instructions: CONFIDENCE_INSTRUCTIONS,
    sections: [
      { label: "Focus area", value: input.focusArea },
      { label: "Upcoming situation", value: input.situation },
      { label: "Comfort level", value: input.comfortLevel },
      { label: "Custom instructions", value: input.customInstructions },
      { label: "Tasks already suggested", value: avoid.length === 0 ? "None" : avoid.map((title) => `- ${title}`).join("\n") },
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
    // Random is resolved here, once, so the saved set and its history show a real focus area.
    const requested = toConfidenceForm(values, CONFIDENCE_DEFAULTS);
    const form: ConfidenceFormValues = {
      ...requested,
      focus: requested.focus === RANDOM_FOCUS ? pickRandomFocus() : requested.focus,
    };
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
    const { entries } = await loadLog(identity.username);
    const finished = entries.filter((entry) => entry.focus === current.form.focus).map((entry) => entry.title);
    const shown = current.result.tasks.map((task) => task.title);
    const result = await generateTasks(current.form, [...new Set([...shown, ...finished.slice(-15)])]);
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
    if (next.entries.some((entry) => entry.id === id)) {
      // The task title is AI text built from the person's situation, so the label stays fixed.
      await recordActivity(identity.username, [{ key: `practice:confidence:${id}`, day: dateKey(new Date()), at: completedAt, source: "practice", area: "people", proof: "self", label: "Real-life confidence task" }]);
    }
    return { ok: true, data: next };
  } catch (error) {
    return failure(error);
  }
}

/** Sets the day the user plans to try the round in progress. Pass null to clear it. */
export async function planConfidenceRoundAction(plannedFor: string | null): Promise<ActionResult<ConfidenceLog>> {
  try {
    if (plannedFor !== null && !isDay(plannedFor)) return { ok: false, error: "Choose a valid date." };
    const identity = await getCurrentIdentity();
    const next = await changeLog(identity.username, (prev) => planRound(prev, plannedFor));
    return { ok: true, data: next };
  } catch (error) {
    return failure(error);
  }
}

/** Changes the note on a finished history entry. */
export async function updateConfidenceEntryAction(id: string, reflection: string): Promise<ActionResult<ConfidenceLog>> {
  try {
    if (typeof id !== "string" || id === "") return { ok: false, error: "This entry could not be found." };
    const text = reflectionOf(reflection).trim();
    const identity = await getCurrentIdentity();
    const next = await changeLog(identity.username, (prev) => editEntryReflection(prev, id, text));
    return { ok: true, data: next };
  } catch (error) {
    return failure(error);
  }
}

/** Removes a finished entry from the history. */
export async function deleteConfidenceEntryAction(id: string): Promise<ActionResult<ConfidenceLog>> {
  try {
    if (typeof id !== "string" || id === "") return { ok: false, error: "This entry could not be found." };
    const identity = await getCurrentIdentity();
    const next = await changeLog(identity.username, (prev) => removeEntry(prev, id));
    await removeActivity(identity.username, [`practice:confidence:${id}`]);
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
