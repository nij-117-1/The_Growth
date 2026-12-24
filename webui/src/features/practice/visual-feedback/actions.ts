// src/features/practice/visual-feedback/actions.ts
/**
 * Server Actions for Visual Feedback. The owner comes from validateIdentity(). The photo is sent
 * to the model for this one request and is not stored. Only the text critique, and a tiny
 * thumbnail if the learner chose to keep one, are saved.
 */
"use server";

import { randomUUID } from "node:crypto";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { AiNotConfiguredError, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { addEntry, readEntries, removeEntry } from "./lib/store";
import { checkImageBytes } from "./lib/image-check";
import { entryFromModel } from "./lib/normalize";
import { feedbackInstructions, rubricText } from "./lib/prompt";
import { rubricById, rubricForKind } from "./lib/rubrics";
import { previousAttempt } from "./lib/stats";
import { feedbackOrder, feedbackSchema } from "./lib/schema";
import { validateInput } from "./lib/validate";
import type { ActionResult, GenerateOutcome, VisualFeedbackEntry } from "./types";

const TEMPERATURE = 0.3;

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

export async function generateFeedbackAction(file: File | null, input: unknown): Promise<ActionResult<GenerateOutcome>> {
  try {
    const identity = await validateIdentity();
    const form = validateInput(input);
    if (!form.ok) return form;
    if (!file) return { ok: false, error: "Choose a photo first." };

    const bytes = new Uint8Array(await file.arrayBuffer());
    const checked = checkImageBytes(file.type, bytes);
    if ("error" in checked) return { ok: false, error: checked.error };

    const scope = await getMasterSubjectScope(identity.username);
    const kind = scope.subject?.kind ?? "knowledge";
    const { skill, focus, level, thumbnail } = form.value;
    const rubric = form.value.rubric ? rubricById(form.value.rubric) : rubricForKind(kind);
    // The earlier fixes let the critique say whether they were acted on.
    const previous = scope.activeId
      ? previousAttempt(await readEntries(identity.username, scope), skill, rubric.id)
      : null;

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: feedbackInstructions(rubric, kind === "physical"),
      sections: [
        { label: "What the image shows", value: skill },
        { label: "What the learner wants feedback on", value: focus },
        { label: "Learner level", value: level },
        { label: "Rubric", value: rubricText(rubric) },
        ...(previous
          ? [{ label: "Previous attempt", value: `Fixes suggested: ${previous.fixes.join(" | ")}\nDrill: ${previous.drill}` }]
          : []),
      ],
      images: [{ mimeType: checked.type, base64: Buffer.from(bytes).toString("base64") }],
      schema: feedbackSchema,
      toolName: "report_visual_feedback",
      toolDescription: "Return the observations, a 1-5 rating per rubric criterion, strengths, fixes, a drill and the limits of a photo.",
      orderRule: feedbackOrder,
      temperature: TEMPERATURE,
      masterSubject: scope.subject,
    });
    if (!result.ok) {
      console.error("Visual feedback failed:", result.error);
      return { ok: false, error: result.error };
    }

    const entry = entryFromModel({
      output: previous ? result.data : { ...result.data, since_last: "" },
      rubric,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      skill,
      focus,
      level,
      kind,
      masterSubjectId: scope.activeId ?? undefined,
      thumbnail,
    });
    if (entry.criteria.length === 0) {
      return { ok: false, error: "The model did not rate any criteria. Try again, or use a clearer photo." };
    }

    if (!scope.activeId) return { ok: true, data: { entry, saved: false, entries: [] } };
    await addEntry(identity.username, scope, entry);
    return { ok: true, data: { entry, saved: true, entries: await readEntries(identity.username, scope) } };
  } catch (error) {
    return failure(error);
  }
}

export async function deleteFeedbackAction(id: string): Promise<ActionResult<VisualFeedbackEntry[]>> {
  try {
    const identity = await validateIdentity();
    if (typeof id !== "string" || !id) return { ok: false, error: "Nothing to delete." };
    const scope = await getMasterSubjectScope(identity.username);
    await removeEntry(identity.username, scope, id);
    return { ok: true, data: await readEntries(identity.username, scope) };
  } catch (error) {
    return failure(error);
  }
}

export async function loadFeedbackAction(): Promise<ActionResult<VisualFeedbackEntry[]>> {
  try {
    const identity = await validateIdentity();
    const scope = await getMasterSubjectScope(identity.username);
    return { ok: true, data: await readEntries(identity.username, scope) };
  } catch (error) {
    return failure(error);
  }
}
