/** Server Actions for Create: history of saves, and "Try it this week". The owner comes from validateIdentity(). */
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { removeActivity } from "@/features/activity-log/lib/store";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readAttempts } from "../lib/store";
import { LIMITS, type ActionResult } from "../types";
import { recordSession } from "../progress/lib/store";
import { cleanPair, MAX_WORD, type Pair } from "./lib/mixer";
import { MAX_HAPPENED, MAX_TRIES, MAX_TRY } from "./lib/tries";
import { updateTries } from "./lib/store";

const fail = (error: unknown): { ok: false; error: string } => ({
  ok: false,
  error: error instanceof Error ? error.message : "Request failed.",
});

const questionSchema = z.object({
  question: z.string().min(1).max(LIMITS.prompt).describe("One open question, one sentence, that many different ideas could answer."),
});

/** Idea Gym: a fresh question for the list. The person can edit it before starting. */
export async function newQuestionAction(previous: string): Promise<ActionResult<string>> {
  try {
    await validateIdentity();
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions:
        "You write one open question for an idea-listing game. It must invite many different answers, from everyday life or everyday objects. It must not be a yes or no question. Use plain, friendly language and one sentence. Make it clearly different from the previous question.",
      sections: [
        { label: "Previous question", value: String(previous).slice(0, LIMITS.prompt) },
        { label: "Variety seed", value: randomUUID() },
      ],
      schema: questionSchema,
      toolName: "give_question",
      toolDescription: "Return the open question.",
      temperature: 0.9,
    });
    return result.ok ? { ok: true, data: result.data.question.trim() } : result;
  } catch (error) {
    return fail(error);
  }
}

const pairSchema = z.object({
  first: z.string().min(1).max(MAX_WORD).describe("A concrete everyday thing, 1 to 3 words."),
  second: z.string().min(1).max(MAX_WORD).describe("A different concrete everyday thing, 1 to 3 words, from an unrelated area."),
});

/** Idea Mixer: two unrelated everyday things, written by the AI when the person asks. */
export async function newPairAction(previous: Pair): Promise<ActionResult<Pair>> {
  try {
    await validateIdentity();
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions:
        "You pick two very different everyday things for a creative combining game, such as an object, a place, a job, a food or an animal. They must be family-friendly and safe. Do not pick two things from the same area. Do not reuse the previous things.",
      sections: [
        { label: "Previous things", value: previous.join(" and ") },
        { label: "Variety seed", value: randomUUID() },
      ],
      schema: pairSchema,
      toolName: "give_pair",
      toolDescription: "Return two unrelated everyday things.",
      temperature: 0.9,
    });
    if (!result.ok) return result;
    const pair = cleanPair(result.data, previous);
    if (!pair) return { ok: false, error: "The AI gave two things that do not fit. Try again." };
    return { ok: true, data: pair };
  } catch (error) {
    return fail(error);
  }
}

const saved = z.object({
  attemptId: z.string().max(64),
  ideas: z.number().int().min(1).max(100).optional(),
  kinds: z.number().int().min(0).max(100).optional(),
});

/** After a Create save. Checks the saved work is really there before counting it. */
export async function noteCreateSaveAction(input: z.input<typeof saved>): Promise<void> {
  try {
    const { username } = await validateIdentity();
    const { attemptId, ideas, kinds } = saved.parse(input);
    const attempt = (await readAttempts(username)).find((item) => item.id === attemptId && item.app === "create");
    if (!attempt || !ideas) return;
    // Only the Idea Gym score is kept here. The save itself is already counted under gym:attempt:<id>
    // by saveAttemptAction/coachAction, so logging it again would count one save twice.
    await recordSession(username, {
      key: `gym:create:${attempt.id}`,
      result: { area: "ideas", activity: "Idea Gym", correct: ideas, total: kinds ?? 0 },
    });
  } catch (error) {
    console.error("[create] Could not note the save:", error);
  }
}

const idea = z.string().trim().min(1).max(MAX_TRY);

export async function addTryAction(text: string): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    const parsed = idea.parse(text);
    await updateTries(username, (list) => [{ id: randomUUID(), at: new Date().toISOString(), idea: parsed, happened: "" }, ...list].slice(0, MAX_TRIES));
    revalidatePath("/gym/create");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function reportTryAction(id: string, happened: string): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    const target = z.string().max(64).parse(id);
    const text = z.string().trim().min(1).max(MAX_HAPPENED).parse(happened);
    await updateTries(username, (list) => list.map((item) => (item.id === target ? { ...item, happened: text } : item)));
    await recordSession(username, { key: `gym:try:${target}`, log: { area: "craft", label: "Tried an idea", proof: "self" } });
    revalidatePath("/gym/create");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function deleteTryAction(id: string): Promise<{ ok: boolean }> {
  try {
    const { username } = await validateIdentity();
    const target = z.string().max(64).parse(id);
    await updateTries(username, (list) => list.filter((item) => item.id !== target));
    await removeActivity(username, [`gym:try:${target}`]);
    revalidatePath("/gym/create");
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
