// src/features/gym/actions.ts
/** Server Actions for Mind Gym. The owner comes from validateIdentity(). Photos are never stored. */
"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import type { Area } from "@/features/activity-log/types";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { checkImageBytes } from "@/features/practice/visual-feedback/lib/image-check";
import { findExercise } from "./catalog";
import { readAttempts, updateAttempts } from "./lib/store";
import { LIMITS, type ActionResult, type Attempt, type CoachFeedback, type GymApp } from "./types";

const fail = (error: unknown): { ok: false; error: string } => ({
  ok: false,
  error: error instanceof Error ? error.message : "Request failed.",
});

const challengeSchema = z.object({ task: z.string().describe("The task, in plain words, under 120 words. No answer.") });

export async function newChallengeAction(exerciseId: string, field: string, previous: string, stuck = ""): Promise<ActionResult<string>> {
  try {
    await validateIdentity();
    const exercise = findExercise(exerciseId);
    if (!exercise) return { ok: false, error: "Unknown exercise." };
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: `You write one short practice task. ${exercise.challenge}\nUse everyday language. Make it clearly different from the previous task. If a stuck point is given, make the task about that exact point.`,
      sections: [
        { label: "Field", value: String(field).slice(0, LIMITS.field) },
        { label: "What feels stuck", value: String(stuck).slice(0, LIMITS.response) },
        { label: "Previous task", value: String(previous).slice(0, LIMITS.prompt) },
        { label: "Variety seed", value: randomUUID() },
      ],
      schema: challengeSchema,
      toolName: "give_task",
      toolDescription: "Return the practice task.",
      temperature: 0.9,
    });
    return result.ok ? { ok: true, data: result.data.task } : result;
  } catch (error) {
    return fail(error);
  }
}

const feedbackSchema = z.object({
  strength: z.string().describe("One specific thing done well."),
  improve: z.string().describe("The one most useful thing to improve, said kindly."),
  nextStep: z.string().describe("A small action to try on a retry."),
  example: z.string().describe("A short example or the answer, only if it helps learning. Otherwise empty."),
});

const attemptSchema = z.object({
  id: z.string().max(64).optional(),
  exerciseId: z.string().max(80),
  field: z.string().trim().max(LIMITS.field),
  prompt: z.string().trim().max(LIMITS.prompt),
  response: z.string().trim().max(LIMITS.response),
});
export type AttemptInput = z.input<typeof attemptSchema>;

const GYM_AREAS: Record<GymApp, Area> = { create: "craft", studio: "craft", think: "mind", feel: "mind" };
const attemptKey = (id: string) => `gym:attempt:${id}`;

async function persist(username: string, input: z.output<typeof attemptSchema>, feedback: CoachFeedback | null) {
  const exercise = findExercise(input.exerciseId);
  if (!exercise) throw new Error("Unknown exercise.");
  const now = new Date().toISOString();
  const id = input.id ?? randomUUID();
  let saved!: Attempt;
  await updateAttempts(username, (list) => {
    const old = list.find((item) => item.id === id);
    saved = {
      ...input,
      id,
      app: exercise.app,
      // Keep earlier feedback when the same text is saved again.
      feedback: feedback ?? (old?.response === input.response ? old.feedback : null),
      createdAt: old?.createdAt ?? now,
      updatedAt: now,
    };
    return [saved, ...list.filter((item) => item.id !== id)];
  });
  // Dated by the first save, so editing an attempt does not count it again.
  const first = new Date(saved.createdAt);
  await recordActivity(username, [{ key: attemptKey(id), day: dateKey(first), at: saved.createdAt, source: "gym", area: GYM_AREAS[exercise.app], proof: "self", label: exercise.title }]);
  return saved;
}

export async function saveAttemptAction(input: AttemptInput): Promise<ActionResult<Attempt>> {
  try {
    const identity = await validateIdentity();
    const parsed = attemptSchema.safeParse(input);
    if (!parsed.success || !parsed.data.response) return { ok: false, error: "Write something first." };
    return { ok: true, data: await persist(identity.username, parsed.data, null) };
  } catch (error) {
    return fail(error);
  }
}

/** Gets AI feedback on an attempt (text, photo or both) and saves it. */
export async function coachAction(input: AttemptInput, photo: File | null): Promise<ActionResult<Attempt>> {
  try {
    const identity = await validateIdentity();
    const parsed = attemptSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Your answer is too long." };
    const exercise = findExercise(parsed.data.exerciseId);
    if (!exercise) return { ok: false, error: "Unknown exercise." };
    // A text-only exercise never sends a photo to the model, even if one is posted.
    const shot = exercise.input === "text" ? null : photo;
    if (!parsed.data.response && !shot) return { ok: false, error: "Add your attempt first." };

    let images: { mimeType: string; base64: string }[] | undefined;
    if (shot) {
      const bytes = new Uint8Array(await shot.arrayBuffer());
      const checked = checkImageBytes(shot.type, bytes);
      if ("error" in checked) return { ok: false, error: checked.error };
      images = [{ mimeType: checked.type, base64: Buffer.from(bytes).toString("base64") }];
    }

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: `You are a warm, honest practice coach. ${exercise.coach}\nBe specific to this attempt. Never give an IQ or EQ score. You are not a therapist: if the text suggests danger to the person or others, say kindly in "nextStep" to contact local emergency services or a trusted person now.`,
      sections: [
        { label: "Exercise", value: exercise.title },
        { label: "Field", value: parsed.data.field },
        { label: "Task", value: parsed.data.prompt },
        { label: "Attempt", value: parsed.data.response },
      ],
      images,
      schema: feedbackSchema,
      toolName: "give_feedback",
      toolDescription: "Return feedback on the attempt.",
      temperature: 0.4,
    });
    if (!result.ok) return result;
    const response = parsed.data.response || "(photo)";
    return { ok: true, data: await persist(identity.username, { ...parsed.data, response }, result.data) };
  } catch (error) {
    return fail(error);
  }
}

export async function listAttemptsAction(exerciseId: string): Promise<ActionResult<Attempt[]>> {
  try {
    const identity = await validateIdentity();
    const list = await readAttempts(identity.username);
    return { ok: true, data: list.filter((item) => item.exerciseId === exerciseId).slice(0, 20) };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteAttemptAction(id: string): Promise<ActionResult<null>> {
  try {
    const identity = await validateIdentity();
    await updateAttempts(identity.username, (list) => list.filter((item) => item.id !== id));
    await removeActivity(identity.username, [attemptKey(String(id).slice(0, 64))]);
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}
