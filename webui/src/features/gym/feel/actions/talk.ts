/** Conversation practice. The chat is never stored; the browser holds it and sends it each turn. */
"use server";

import { createHash } from "node:crypto";
import { z } from "zod";
import { recordActivity } from "@/features/activity-log/lib/store";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import type { ActionResult } from "../../types";
import { talkSchema, TALK_LIMITS, type TalkFeedback, type TalkInput } from "../types";

const SAFETY =
  "Set safetyConcern to true only if the text suggests real danger to the writer or anyone else (self-harm, violence, abuse).";

const replySchema = z.object({
  safetyConcern: z.boolean(),
  reply: z.string().describe("What you say next, 1 to 3 sentences, in character. No labels or stage directions."),
});

const feedbackSchema = z.object({
  safetyConcern: z.boolean(),
  wentWell: z.string().describe("One specific thing the writer did well."),
  tryInstead: z.string().describe("The one most useful change, said kindly."),
  sayThis: z.string().describe("One sentence they could actually say."),
});

// One line per message, so a message cannot pose as another speaker's line.
const transcript = (messages: TalkInput["messages"]) =>
  messages.map((m) => `${m.from === "you" ? "Writer" : "Other person"}: ${m.text.replace(/\s+/g, " ")}`).join("\n");

async function ask<S extends z.ZodType>(input: TalkInput, instructions: string, schema: S, toolName: string): Promise<ActionResult<z.output<S>>> {
  try {
    await validateIdentity();
    const parsed = talkSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: `Keep each message under ${TALK_LIMITS.message} characters.` };
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: `${instructions} ${SAFETY}`,
      sections: [
        { label: "Other person is the writer's", value: parsed.data.who },
        { label: "Situation", value: parsed.data.situation },
        { label: "Conversation so far", value: transcript(parsed.data.messages) },
      ],
      schema,
      toolName,
      toolDescription: "Return the result.",
      temperature: 0.7,
    });
    return result.ok ? result : { ok: false, error: result.error };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "The AI request failed." };
  }
}

export async function replyAction(input: TalkInput) {
  const manner = input.push
    ? "The writer is practising holding a 'no'. Ask them for something, then when they refuse, push again up to three times, a little harder each time (reasons, then guilt, then sulking). After the third push, accept it if they stayed clear."
    : "You are a real person with their own feelings, who softens when heard and pushes back when blamed.";
  return ask(
    input,
    `This is a conversation practice. You play the other person, realistically. ${manner} Never threaten, be abusive or demeaning. If safetyConcern is true, drop the role and kindly ask the writer to contact local emergency services or a trusted person.`,
    replySchema,
    "say_reply",
  );
}

export async function talkFeedbackAction(input: TalkInput): Promise<ActionResult<TalkFeedback>> {
  const result = await ask(
    input,
    (input.push ? "The writer was practising holding a 'no': judge whether it stayed clear, calm and kind under pushing. " : "") +
      "You are a warm, honest conversation coach. Give short feedback on the writer's messages only, in plain words. This is practice, not therapy. Never give a score or diagnose anyone. If safetyConcern is true, use tryInstead to kindly ask them to contact local emergency services or a trusted person.",
    feedbackSchema,
    "give_feedback",
  );
  if (result.ok && !result.data.safetyConcern) {
    // Same conversation, same key, so asking for feedback twice counts once. No text is logged.
    const day = dateKey(new Date());
    const key = createHash("sha256").update(JSON.stringify(input.messages)).digest("hex").slice(0, 16);
    const { username } = await validateIdentity();
    await recordActivity(username, [{ key: `gym:talk:${key}`, day, at: new Date().toISOString(), source: "gym", area: "people", proof: "session", label: "Conversation practice" }]);
  }
  return result;
}
