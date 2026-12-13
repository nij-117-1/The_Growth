// src/features/learning/what-to-do-now/actions.ts
/**
 * Server Actions for What To Do Now. The model is called with the signed-in
 * user's own AI settings. The form and last result are saved per user.
 */
"use server";

import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { toWhatToDoNowResult } from "./lib/normalise";
import { whatToDoNowInstructions, whatToDoNowOrder, whatToDoNowSchema } from "./lib/schema";
import { readWhatToDoNowDraft, writeWhatToDoNowDraft } from "./lib/store";
import { describeDateTime, EXTRA_INFO_MAX, GOALS_MAX, requireText, SITUATION_MAX } from "./lib/validate";
import type { ActionResult, WhatToDoNowDraft, WhatToDoNowFormValues, WhatToDoNowResult } from "./types";

const TEMPERATURE = 0.4;

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

export async function loadWhatToDoNowDraft(): Promise<ActionResult<WhatToDoNowDraft>> {
  try {
    const identity = await getCurrentIdentity();
    return { ok: true, data: await readWhatToDoNowDraft(identity.username) };
  } catch (error) {
    return failure(error);
  }
}

export async function saveWhatToDoNowDraft(draft: WhatToDoNowDraft): Promise<ActionResult> {
  try {
    const identity = await getCurrentIdentity();
    await writeWhatToDoNowDraft(identity.username, draft);
    return { ok: true, data: undefined };
  } catch (error) {
    return failure(error);
  }
}

/**
 * Picks the next actions. `localNow` is the browser's current local time
 * ("YYYY-MM-DD HH:MM"), used when the user leaves the date empty, so the model
 * sees the user's time zone rather than the server's.
 */
export async function getNextActions(
  values: WhatToDoNowFormValues,
  localNow: string,
): Promise<ActionResult<WhatToDoNowResult>> {
  try {
    const input = {
      goals: requireText(values.goals, "Goals", GOALS_MAX),
      currentDateTime: describeDateTime(values.dateTime.trim() || localNow),
      currentSituation: requireText(values.situation, "Current situation", SITUATION_MAX),
      additionalInfo: values.extraInfo.trim().slice(0, EXTRA_INFO_MAX) || "None",
    };
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: whatToDoNowInstructions,
      sections: [
        { label: "Goals", value: input.goals },
        { label: "Current date and time", value: input.currentDateTime },
        { label: "Current situation", value: input.currentSituation },
        { label: "Additional info", value: input.additionalInfo },
      ],
      schema: whatToDoNowSchema,
      toolName: "decide_next_actions",
      toolDescription: "Return the time context, the actions to do now, what to avoid, and the next checkpoint.",
      orderRule: whatToDoNowOrder,
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    return { ok: true, data: toWhatToDoNowResult(result.data) };
  } catch (error) {
    return failure(error);
  }
}
