// src/features/learning/what-to-do-now/actions.ts
/**
 * Server Actions for What To Do Now. The model is called with the signed-in
 * user's own AI settings. The form and last result are saved per user.
 */
"use server";

import { z } from "zod";
import { listRoadmapsAction } from "@/features/learning/roadmap/actions/crud";
import { nextOpenTitle } from "@/features/learning/roadmap/lib/progress";
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { toWhatToDoNowResult } from "./lib/normalise";
import { whatToDoNowInstructions, whatToDoNowOrder, whatToDoNowSchema } from "./lib/schema";
import { readWhatToDoNowDraft, writeWhatToDoNowDraft } from "./lib/store";
import { describeDateTime, EXTRA_INFO_MAX, GOALS_MAX, requireText, SITUATION_MAX } from "./lib/validate";
import type { ActionResult, WhatToDoNowDraft, WhatToDoNowFormValues, WhatToDoNowResult } from "./types";

const TEMPERATURE = 0.4;

const valuesSchema = z.object({
  goals: z.string(),
  dateTime: z.string().max(40),
  situation: z.string(),
  extraInfo: z.string(),
});
const doneSchema = z.array(z.string().max(500)).max(20);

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

/** One "subject: next open point" line per unfinished roadmap, newest first. */
export async function loadRoadmapGoals(): Promise<ActionResult<string[]>> {
  try {
    const roadmaps = await listRoadmapsAction();
    const lines = roadmaps.flatMap((roadmap) => {
      const next = nextOpenTitle(roadmap);
      return next ? [`${roadmap.subject}: ${next}`] : [];
    });
    return { ok: true, data: lines.slice(0, 5) };
  } catch {
    return { ok: false, error: "Could not read your roadmaps. Try again." };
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
  alreadyDone: string[] = [],
): Promise<ActionResult<WhatToDoNowResult>> {
  try {
    await getCurrentIdentity();
    const parsed = valuesSchema.safeParse(values);
    const done = doneSchema.safeParse(alreadyDone);
    if (!parsed.success || !done.success) return { ok: false, error: "The form could not be read. Reload and try again." };
    values = parsed.data;
    const input = {
      goals: requireText(values.goals, "Goals", GOALS_MAX),
      currentDateTime: describeDateTime(values.dateTime.trim() || localNow),
      currentSituation: requireText(values.situation, "Current situation", SITUATION_MAX),
      additionalInfo: values.extraInfo.trim().slice(0, EXTRA_INFO_MAX) || "None",
    };
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: whatToDoNowInstructions,
      sections: [
        { label: "Goals", value: input.goals },
        { label: "Current date and time", value: input.currentDateTime },
        { label: "Current situation", value: input.currentSituation },
        { label: "Additional info", value: input.additionalInfo },
        { label: "Already done", value: done.data.join("\n") || "None" },
      ],
      schema: whatToDoNowSchema,
      toolName: "decide_next_actions",
      toolDescription: "Return the time context, the actions to do now, what to avoid, and the next checkpoint.",
      orderRule: whatToDoNowOrder,
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    const plan = toWhatToDoNowResult(result.data);
    // An empty plan is a failure: keep the previous one on screen.
    if (plan.doNow.length === 0) return { ok: false, error: "No actions came back. Add a little more detail and try again." };
    return { ok: true, data: { ...plan, doNow: plan.doNow.slice(0, 3).map((item) => ({ ...item, done: false })) } };
  } catch (error) {
    return failure(error);
  }
}
