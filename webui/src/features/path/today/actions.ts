/** Server Actions for Today's Training. The owner comes from validateIdentity(). */
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { addTrainingMinutes } from "@/features/body/lib/store";
import { getDeviceDay } from "@/features/device-day/server";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { activePath, currentStage } from "../lib/paths";
import { readDayLogs, readPaths, updatePaths } from "../lib/store";
import { PACKS, type ActionResult } from "../types";
import type { LogOutcome } from "./lib/log-entry";
import { syncPracticeLog } from "./lib/practice";
import { bodyToday, buildSession, nextCheckpoint, phaseFor, sessionKey } from "./lib/plan";
import { readToday, updateToday } from "./lib/store";
import { MINUTE_CHOICES, type SavedSteps } from "./types";

const id = z.string().min(1).max(64);
const minutes = z.union([z.literal(MINUTE_CHOICES[0]), z.literal(MINUTE_CHOICES[1]), z.literal(MINUTE_CHOICES[2])]);

function fail(error: unknown): { ok: false; error: string } {
  console.error("[path/today]", error);
  return { ok: false, error: "That did not work. Please try again." };
}

const GONE = { ok: false, error: "Your path has changed. Reload the page." } as const;

const doneSchema = z.object({ pathId: id, checkpointId: id, minutes: z.number().int().min(1).max(240), done: z.boolean() });

/** Marks today's session on a checkpoint as done, or takes that back. The practice log follows. */
export async function markDoneAction(input: z.input<typeof doneSchema>): Promise<ActionResult<{ log: LogOutcome }>> {
  try {
    const { username } = await validateIdentity();
    const parsed = doneSchema.safeParse(input);
    if (!parsed.success) return GONE;
    const { done, ...entry } = parsed.data;
    const path = (await readPaths(username)).paths.find((item) => item.id === entry.pathId);
    const checkpoint = path?.stages.flatMap((stage) => stage.checkpoints).find((item) => item.id === entry.checkpointId);
    if (!checkpoint) return GONE;
    const date = await getDeviceDay();
    let phase = phaseFor([], entry.checkpointId, date);
    let before = 0;
    await updateToday(username, (doc) => {
      before = doc.done.find((item) => item.date === date && item.pathId === entry.pathId && item.checkpointId === entry.checkpointId)?.minutes ?? 0;
      phase = phaseFor(doc.done, entry.checkpointId, date);
      const others = doc.done.filter(
        (item) => !(item.date === date && item.pathId === entry.pathId && item.checkpointId === entry.checkpointId),
      );
      return { ...doc, done: done ? [...others, { ...entry, date }].slice(-800) : others };
    });
    const log = await syncPracticeLog(username, { ...entry, date, topic: checkpoint.text, phase }, done);
    const key = `path-session:${entry.pathId}:${entry.checkpointId}:${date}`;
    const area = path?.pack === "sport" ? "body" : path?.pack === "medicine" ? "knowledge" : "craft";
    if (done) await recordActivity(username, [{ key, day: date, at: null, source: "path", area, proof: "self", label: "Training session", minutes: entry.minutes }]);
    else await removeActivity(username, [key]);
    // Sport sessions also fill the body log, so the minutes are typed once.
    if (path?.pack === "sport") await addTrainingMinutes(username, date, date, (done ? entry.minutes : 0) - before);
    revalidatePath("/path");
    return { ok: true, data: { log } };
  } catch (error) {
    return fail(error);
  }
}

const tickSchema = z.object({ pathId: id, checkpointId: id, done: z.boolean() });

export async function tickCheckpointAction(input: z.input<typeof tickSchema>): Promise<ActionResult<null>> {
  try {
    const { username } = await validateIdentity();
    const parsed = tickSchema.safeParse(input);
    if (!parsed.success) return GONE;
    const { pathId, checkpointId, done } = parsed.data;
    let found = false;
    let pack = "";
    await updatePaths(username, (doc) => ({
      ...doc,
      paths: doc.paths.map((path) => {
        if (path.id !== pathId) return path;
        pack = path.pack;
        const stages = path.stages.map((stage) => ({
          ...stage,
          checkpoints: stage.checkpoints.map((item) => {
            if (item.id !== checkpointId) return item;
            found = true;
            return { ...item, done };
          }),
        }));
        return { ...path, stages, updatedAt: new Date().toISOString() };
      }),
    }));
    if (!found) return GONE;
    const key = `path-checkpoint:${checkpointId}`;
    const area = pack === "sport" ? "body" : pack === "medicine" ? "knowledge" : "craft";
    if (done) await recordActivity(username, [{ key, day: await getDeviceDay(), at: null, source: "path", area, proof: "self", label: "Path checkpoint" }]);
    else await removeActivity(username, [key]);
    revalidatePath("/path");
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}

const stepsSchema = z.object({
  steps: z
    .array(
      z.object({
        title: z.string().describe("Short name of the step."),
        time: z.string().describe('How long, for example "10 min".'),
        how: z.string().describe("Exactly what to do, in plain words, under 50 words."),
      }),
    )
    .describe("3 to 6 steps whose times add up to the session length."),
  watchOut: z.string().describe("One common mistake or safety point for this session."),
});

const aiSchema = z.object({ minutes, full: z.boolean() });

/** Writes detailed steps for the same session the page shows, and keeps them for today. */
export async function aiStepsAction(input: z.input<typeof aiSchema>): Promise<ActionResult<SavedSteps>> {
  try {
    const { username } = await validateIdentity();
    const parsed = aiSchema.safeParse(input);
    if (!parsed.success) return GONE;
    const today = await getDeviceDay();
    const [doc, saved, logs] = await Promise.all([readPaths(username), readToday(username), readDayLogs(username)]);
    const path = activePath(doc);
    const stage = path && currentStage(path);
    const checkpoint = nextCheckpoint(stage);
    if (!path || !stage || !checkpoint) return GONE;

    const body = bodyToday(logs, today);
    const level = parsed.data.full && body.level === "easy" ? "normal" : body.level;
    const session = buildSession({
      pack: path.pack,
      phase: phaseFor(saved.done, checkpoint.id, today),
      topic: checkpoint.text,
      minutes: parsed.data.minutes,
      level,
    });

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: `You plan one practice session for a person working towards a long-term goal. The person may be a teenager.
Keep to the session length, type and outline given. Use plain words. Be concrete about what to do.
If the pace is "rest", include no physical training and nothing strenuous. If it is "easy", keep it light.
Never advise training through pain, losing weight fast, supplements, drugs or giving up sleep. Do not promise results.
Safety rule for this field: ${PACKS[path.pack].safety}`,
      sections: [
        { label: "Goal", value: path.goal },
        { label: "Field", value: path.field },
        { label: "Current stage", value: stage.title },
        { label: "Checkpoint to work on", value: checkpoint.text },
        { label: "Session type", value: session.name },
        { label: "Session length", value: `${session.minutes} minutes` },
        { label: "Pace", value: level === "unknown" ? "normal" : level },
        { label: "Outline", value: session.blocks.map((block) => `${block.minutes} min: ${block.title}. ${block.how}`).join("\n") },
      ],
      schema: stepsSchema,
      toolName: "give_steps",
      toolDescription: "Return the detailed steps.",
      temperature: 0.4,
    });
    if (!result.ok || result.data.steps.length === 0) {
      console.error("[path/today] AI steps failed:", result.ok ? "no steps" : result.error);
      return { ok: false, error: "The AI could not write the steps. Your session above still works." };
    }
    const detail: SavedSteps = {
      steps: result.data.steps.slice(0, 8),
      watchOut: result.data.watchOut,
      key: sessionKey(today, checkpoint.id, session),
    };
    await updateToday(username, (current) => ({ ...current, detail }));
    return { ok: true, data: detail };
  } catch (error) {
    return fail(error);
  }
}
