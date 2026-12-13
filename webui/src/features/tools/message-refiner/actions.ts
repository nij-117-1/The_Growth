"use server";
// Server actions for the Message Refiner. Ax runs here only. Each action returns { ok, data } or { ok: false, error }.

import { ax } from "@ax-llm/ax";
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import { toMessageRefinerResult } from "./lib/normalise";
import { restoreRefinement, type SavedMessageRefinement } from "./lib/persistence";
import { messageEditSignature, messageRefinerSignature } from "./lib/signatures";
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
    const { llm } = await getLlmForCurrentUser();
    const raw = await ax(messageRefinerSignature).forward(llm, input, {
      modelConfig: { temperature: TEMPERATURE },
    });
    const saved: SavedMessageRefinement = { form, result: toMessageRefinerResult(raw) };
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
    const { llm } = await getLlmForCurrentUser();
    const raw = await ax(messageEditSignature).forward(llm, input, {
      modelConfig: { temperature: TEMPERATURE },
    });
    return { ok: true, data: toMessageRefinerResult(raw) };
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
