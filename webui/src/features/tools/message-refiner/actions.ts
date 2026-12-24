"use server";
// Server actions for the Message Refiner. The model runs here only. Each action returns { ok, data } or { ok: false, error }.

import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { toMessageRefinerResult } from "./lib/normalise";
import { restoreRefinement, type SavedMessageRefinement } from "./lib/persistence";
import { MESSAGE_EDIT_INSTRUCTIONS, MESSAGE_REFINER_INSTRUCTIONS, messageEditSchema, messageRefinerSchema } from "./lib/schema";
import { AUDIENCE_MAX, EDIT_INSTRUCTION_MAX, GOAL_MAX, MESSAGE_MAX, optionalText, requireText, SUBJECT_MAX } from "./lib/validate";
import { isTone } from "./options";
import type { ActionResult, MessageEditValues, MessageRefinerFormValues, MessageRefinerResult, MessageTone } from "./types";

const RESULT_NAMESPACE = "message-refiner.result";
const TEMPERATURE = 0.5;

function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function toneOf(value: unknown): MessageTone {
  return isTone(value) ? value : "friendly";
}

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

export async function refineMessageAction(values: MessageRefinerFormValues): Promise<ActionResult<SavedMessageRefinement>> {
  try {
    const form: MessageRefinerFormValues = {
      message: asText(values?.message),
      tone: toneOf(values?.tone),
      audience: asText(values?.audience),
      goal: asText(values?.goal),
    };
    const input = {
      message: requireText(form.message, "Message", MESSAGE_MAX),
      tone: form.tone,
      audience: optionalText(form.audience, AUDIENCE_MAX) ?? "None",
      goal: optionalText(form.goal, GOAL_MAX) ?? "None",
    };
    const identity = await getCurrentIdentity();
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: MESSAGE_REFINER_INSTRUCTIONS,
      sections: [
        { label: "Message", value: input.message },
        { label: "Tone", value: input.tone },
        { label: "Audience", value: input.audience },
        { label: "Goal", value: input.goal },
      ],
      schema: messageRefinerSchema,
      toolName: "return_refined_message",
      toolDescription: "Return the refined message, its subject line, and the list of changes.",
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    const saved: SavedMessageRefinement = { form, result: toMessageRefinerResult(result.data) };
    await writeUserData(identity.username, RESULT_NAMESPACE, saved);
    return { ok: true, data: saved };
  } catch (error) {
    return failure(error);
  }
}

/** Applies one edit instruction to the refined message the user may have already changed. */
export async function editMessageAction(values: MessageEditValues): Promise<ActionResult<MessageRefinerResult>> {
  try {
    const input = {
      message: requireText(asText(values?.message), "Message", MESSAGE_MAX),
      currentSubjectLine: optionalText(asText(values?.subjectLine), SUBJECT_MAX) ?? "None",
      instruction: requireText(asText(values?.instruction), "Edit instruction", EDIT_INSTRUCTION_MAX),
      tone: toneOf(values?.tone),
      audience: optionalText(asText(values?.audience), AUDIENCE_MAX) ?? "None",
      goal: optionalText(asText(values?.goal), GOAL_MAX) ?? "None",
    };
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: MESSAGE_EDIT_INSTRUCTIONS,
      sections: [
        { label: "Message", value: input.message },
        { label: "Current subject line", value: input.currentSubjectLine },
        { label: "Edit instruction", value: input.instruction },
        { label: "Tone", value: input.tone },
        { label: "Audience", value: input.audience },
        { label: "Goal", value: input.goal },
      ],
      schema: messageEditSchema,
      toolName: "return_message_edit",
      toolDescription: "Return the edited message, its subject line, and the list of changes made in this edit.",
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    return { ok: true, data: toMessageRefinerResult(result.data) };
  } catch (error) {
    return failure(error);
  }
}

/** The signed-in user's last refined message, or null when none is saved. */
export async function loadMessageRefinementAction(): Promise<ActionResult<SavedMessageRefinement | null>> {
  try {
    const identity = await getCurrentIdentity();
    const raw = await readUserData<unknown>(identity.username, RESULT_NAMESPACE, null);
    return { ok: true, data: restoreRefinement(raw) };
  } catch (error) {
    return failure(error);
  }
}

/** Clears the saved refined message for the signed-in user. The form draft in the browser is kept. */
export async function clearMessageRefinementAction(): Promise<ActionResult<null>> {
  try {
    const identity = await getCurrentIdentity();
    await writeUserData<null>(identity.username, RESULT_NAMESPACE, null);
    return { ok: true, data: null };
  } catch (error) {
    return failure(error);
  }
}

/** Saves the refined message after a hand edit or an AI edit. */
export async function saveMessageRefinementAction(saved: SavedMessageRefinement): Promise<ActionResult<SavedMessageRefinement>> {
  try {
    const restored = restoreRefinement(saved);
    if (!restored) return { ok: false, error: "There is no refined message to save." };
    const identity = await getCurrentIdentity();
    await writeUserData(identity.username, RESULT_NAMESPACE, restored);
    return { ok: true, data: restored };
  } catch (error) {
    return failure(error);
  }
}
