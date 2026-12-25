/** Role play and feedback. The browser holds the chat; only finished feedback is stored. */
"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { activePath } from "../lib/paths";
import { readPaths } from "../lib/store";
import { PACKS, type ActionResult } from "../types";
import { transcript } from "./lib/situations";
import { updateSaved } from "./lib/store";
import { findScenario } from "./scenarios";
import { OWN_ID, SITUATION_LIMITS, talkSchema, type FeedbackResult, type SavedFeedback, type TalkInput } from "./types";

const COMMON = [
  "This is a practice role play for someone preparing for a real moment. The learner may be a teenager, so keep everything suitable for that age: no sexual content, graphic violence, slurs or demeaning talk.",
  "Every person in the role play is invented. Do not pose as a real, named person. Do not give medical, legal or training instructions for a real case.",
  "If the situation asks for something unsuitable or harmful, say kindly that you cannot practise that and suggest a suitable version.",
  "Set safetyConcern to true only if the learner seems to be in real danger or to threaten real harm to someone (self-harm, violence, abuse). A difficult topic inside the role play, such as illness or bad news, is not danger.",
].join(" ");

const GROUP =
  "This is a group scene. Play all the named teammates: in a reply, write each speaker's words as 'Name: words', at most two speakers, with one quieter person and one who talks over others. In feedback, say whether the learner included everyone and agreed who does what.";

const replySchema = z.object({
  safetyConcern: z.boolean(),
  reply: z.string().describe("What you say next, 1 to 3 sentences, in character. No labels or stage directions."),
});

const feedbackSchema = z.object({
  safetyConcern: z.boolean(),
  wentWell: z.string().describe("What the learner did well, naming something they actually said. 1 or 2 sentences."),
  changeOne: z.string().describe("The single most useful thing to change next time, said kindly. 1 or 2 sentences."),
  betterLine: z.string().describe("A better line the learner could say, written as they would say it."),
});

const NO_ANSWER = "The AI could not answer. Your text is kept. Try again.";

async function ask<S extends z.ZodType>(input: TalkInput, task: string, schema: S, toolName: string) {
  const identity = await validateIdentity();
  const parsed = talkSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: `Keep each message under ${SITUATION_LIMITS.message} characters.` };
  }
  const { pack, scenarioId, who, detail, messages } = parsed.data;
  const scenario = findScenario(pack, scenarioId);
  if (!scenario && (scenarioId !== OWN_ID || !who || !detail)) {
    return { ok: false as const, error: "Choose a situation first." };
  }
  const path = activePath(await readPaths(identity.username));
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: `${task} ${COMMON} ${scenario?.group ? GROUP : ""}`,
    sections: [
      { label: "Kind of field", value: PACKS[pack].name },
      { label: "The learner's field", value: path?.pack === pack ? path.field : "" },
      { label: "Situation", value: scenario ? `${scenario.title}. The learner is practising to: ${scenario.goal}` : "Described by the learner" },
      { label: "The other person is", value: scenario?.role ?? who },
      { label: "Details from the learner", value: detail },
      { label: "Conversation so far", value: transcript(scenario?.opening ?? "", messages) },
    ],
    schema,
    toolName,
    toolDescription: "Return the result.",
    temperature: 0.7,
  });
  if (!result.ok) return { ok: false as const, error: NO_ANSWER };
  return {
    ok: true as const,
    data: result.data as z.output<S>,
    username: identity.username,
    pathId: path?.id ?? "",
    title: scenario?.title ?? `Own: ${who}`,
  };
}

export async function replyAction(input: TalkInput): Promise<ActionResult<{ reply: string; safetyConcern: boolean }>> {
  try {
    const result = await ask(
      input,
      "Play the other person, realistically: they have their own feelings, respond to what was actually said, and are never abusive. Do not coach or grade during the role play. If safetyConcern is true, drop the role and kindly ask the learner to contact local emergency services or a trusted person.",
      replySchema,
      "say_reply",
    );
    if (!result.ok) return result;
    const reply = result.data.reply.trim().slice(0, SITUATION_LIMITS.message * 2);
    if (!reply) return { ok: false, error: NO_ANSWER };
    return { ok: true, data: { reply, safetyConcern: result.data.safetyConcern } };
  } catch {
    return { ok: false, error: NO_ANSWER };
  }
}

export async function feedbackAction(input: TalkInput): Promise<ActionResult<FeedbackResult>> {
  try {
    const result = await ask(
      input,
      "You are now a warm, honest coach. Give short, specific feedback on the learner's lines only, in plain words. Never give a score, grade or diagnosis, and never promise success. If safetyConcern is true, use changeOne to kindly ask them to contact local emergency services or a trusted person.",
      feedbackSchema,
      "give_feedback",
    );
    if (!result.ok) return result;
    const clip = (text: string) => text.trim().slice(0, SITUATION_LIMITS.feedback);
    const feedback = {
      wentWell: clip(result.data.wentWell),
      changeOne: clip(result.data.changeOne),
      betterLine: clip(result.data.betterLine),
    };
    const { safetyConcern } = result.data;

    let saved: SavedFeedback | null = null;
    if (!safetyConcern) {
      const record: SavedFeedback = {
        ...feedback,
        id: randomUUID(),
        pathId: result.pathId,
        title: result.title.slice(0, 120),
        createdAt: new Date().toISOString(),
      };
      try {
        await updateSaved(result.username, (list) => [record, ...list].slice(0, SITUATION_LIMITS.saved));
        saved = record;
      } catch {
        // The person still gets the feedback; the screen says it was not saved.
      }
      await recordActivity(result.username, [{ key: `path:situation:${record.id}`, day: dateKey(new Date()), at: record.createdAt, source: "path", area: "people", proof: "session", label: "Situation practice" }]);
    }
    return { ok: true, data: { feedback, safetyConcern, saved } };
  } catch {
    return { ok: false, error: NO_ANSWER };
  }
}

export async function deleteFeedbackAction(id: string): Promise<ActionResult<null>> {
  try {
    const identity = await validateIdentity();
    const parsed = z.string().min(1).max(64).safeParse(id);
    if (!parsed.success) return { ok: false, error: "Could not delete. Reload the page and try again." };
    await updateSaved(identity.username, (list) => list.filter((item) => item.id !== parsed.data));
    await removeActivity(identity.username, [`path:situation:${parsed.data}`]);
    return { ok: true, data: null };
  } catch {
    return { ok: false, error: "Could not delete. Try again." };
  }
}
