/** Server Actions for the Body area. The owner comes from validateIdentity(). Nothing is sent to an AI. */
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { shiftDay } from "@/features/tools/food-diary/lib/days";
import { emptyDoc, sleepHours, upsertByDate } from "./lib/body";
import { setTick } from "./lib/sleep-view";
import { addTrainingMinutes, clearDaySleep, patchDayLog, readBody, updateBody } from "./lib/store";
import { CheckSchema, EXPERIMENTS, MoveSchema, PLATE_HABITS, SettingsSchema, SleepSchema, WIND_DOWN, type ActionResult, type BodyDoc } from "./types";

async function change(update: (doc: BodyDoc) => BodyDoc, then?: (username: string, doc: BodyDoc) => Promise<unknown>): Promise<ActionResult<BodyDoc>> {
  const { username } = await validateIdentity();
  try {
    const doc = await updateBody(username, update);
    await then?.(username, doc);
    revalidatePath("/personal/body", "layout");
    return { ok: true, data: doc };
  } catch (error) {
    console.error("[body] Could not save:", error);
    return { ok: false, error: "That could not be saved. Please try again." };
  }
}

const bad = (error: z.ZodError): { ok: false; error: string } => ({ ok: false, error: error.issues[0]?.message ?? "Check the values." });
const FUTURE = { ok: false, error: "You cannot log a day that has not happened yet." } as const;
const entry = (key: string, day: string, label: string, minutes?: number) =>
  ({ key, day, at: null, source: "tools", area: "body", proof: "self", label, ...(minutes ? { minutes } : {}) }) as const;

export async function saveNightAction(input: unknown): Promise<ActionResult<BodyDoc>> {
  const parsed = SleepSchema.safeParse(input);
  if (!parsed.success) return bad(parsed.error);
  const night = parsed.data;
  const today = await getDeviceDay();
  if (night.date > today) return FUTURE;
  return change(
    (doc) => ({ ...doc, nights: upsertByDate(doc.nights, night) }),
    async (username) => {
      await patchDayLog(username, night.date, today, () => ({ sleepHours: sleepHours(night) }));
      await recordActivity(username, [entry(`body-sleep:${night.date}`, night.date, "Sleep log")]);
    },
  );
}

export async function deleteNightAction(date: string): Promise<ActionResult<BodyDoc>> {
  const today = await getDeviceDay();
  return change(
    (doc) => ({ ...doc, nights: doc.nights.filter((night) => night.date !== String(date)) }),
    async (username) => {
      await clearDaySleep(username, String(date), today);
      await removeActivity(username, [`body-sleep:${String(date)}`]);
    },
  );
}

/** Ticks or unticks one wind-down step for today. Idempotent, so a repeated tap cannot flip it twice. */
export async function setWindDownAction(id: string, checked: boolean): Promise<ActionResult<BodyDoc>> {
  const step = WIND_DOWN.find((item) => item.id === id);
  if (!step) return { ok: false, error: "Pick a step from the list." };
  const today = await getDeviceDay();
  return change((doc) => ({ ...doc, windDown: setTick(doc.windDown, today, step.id, checked) }));
}

export async function saveSettingsAction(input: unknown): Promise<ActionResult<BodyDoc>> {
  const parsed = SettingsSchema.safeParse(input);
  if (!parsed.success) return bad(parsed.error);
  return change((doc) => ({ ...doc, settings: parsed.data }));
}

export async function startExperimentAction(id: string | null): Promise<ActionResult<BodyDoc>> {
  if (id !== null && !EXPERIMENTS.some((item) => item.id === id)) return { ok: false, error: "Pick an experiment from the list." };
  const start = await getDeviceDay();
  return change((doc) => ({ ...doc, experiment: id === null ? null : { id, start, done: [] } }));
}

export async function toggleExperimentAction(): Promise<ActionResult<BodyDoc>> {
  const today = await getDeviceDay();
  return change((doc) => {
    const current = doc.experiment;
    if (!current) return doc;
    const done = current.done.includes(today) ? current.done.filter((day) => day !== today) : [...current.done, today].slice(-31);
    return { ...doc, experiment: { ...current, done } };
  });
}

export async function addWaterAction(delta: number): Promise<ActionResult<BodyDoc>> {
  if (delta !== 1 && delta !== -1) return { ok: false, error: "Add or remove one glass." };
  const date = await getDeviceDay();
  return change((doc) => {
    const glasses = Math.min(30, Math.max(0, (doc.water.find((item) => item.date === date)?.glasses ?? 0) + delta));
    return { ...doc, water: upsertByDate(doc.water, { date, glasses }) };
  });
}

export async function togglePlateAction(id: string): Promise<ActionResult<BodyDoc>> {
  if (!PLATE_HABITS.some((item) => item.id === id)) return { ok: false, error: "That habit is not in the list." };
  const date = await getDeviceDay();
  return change((doc) => {
    const ids = doc.plate.find((item) => item.date === date)?.ids ?? [];
    return { ...doc, plate: upsertByDate(doc.plate, { date, ids: ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id] }) };
  });
}

export async function addMoveAction(input: unknown): Promise<ActionResult<BodyDoc>> {
  const parsed = MoveSchema.safeParse(input);
  if (!parsed.success) return bad(parsed.error);
  const today = await getDeviceDay();
  const move = { ...parsed.data, id: randomUUID() };
  // The timer sends the device day, which may be a day ahead of a stale cookie.
  if (move.date > shiftDay(today, 1)) return FUTURE;
  const latest = move.date > today ? move.date : today;
  return change(
    (doc) => ({ ...doc, moves: [move, ...doc.moves].slice(0, 1000) }),
    async (username) => {
      await addTrainingMinutes(username, move.date, latest, move.minutes);
      await recordActivity(username, [entry(`body-move:${move.id}`, move.date, "Movement session", move.minutes)]);
    },
  );
}

export async function deleteMoveAction(id: string): Promise<ActionResult<BodyDoc>> {
  const { username } = await validateIdentity();
  const move = (await readBody(username).catch(() => null))?.moves.find((item) => item.id === id);
  if (!move) return { ok: false, error: "That entry is already gone. Reload the page." };
  const today = await getDeviceDay();
  return change(
    (doc) => ({ ...doc, moves: doc.moves.filter((item) => item.id !== id) }),
    async (owner) => {
      await addTrainingMinutes(owner, move.date, today > move.date ? today : move.date, -move.minutes);
      await removeActivity(owner, [`body-move:${move.id}`]);
    },
  );
}

export async function saveCheckAction(input: unknown): Promise<ActionResult<BodyDoc>> {
  const parsed = CheckSchema.safeParse(input);
  if (!parsed.success) return bad(parsed.error);
  const check = parsed.data;
  if (!Object.keys(check.results).length) return { ok: false, error: "Fill in at least one test." };
  if (check.date > (await getDeviceDay())) return FUTURE;
  return change(
    (doc) => ({ ...doc, checks: upsertByDate(doc.checks, check) }),
    (username) => recordActivity(username, [entry(`body-check:${check.date}`, check.date, "Body check")]),
  );
}

export async function deleteCheckAction(date: string): Promise<ActionResult<BodyDoc>> {
  return change(
    (doc) => ({ ...doc, checks: doc.checks.filter((check) => check.date !== String(date)) }),
    (username) => removeActivity(username, [`body-check:${String(date)}`]),
  );
}

/** Removes everything kept on the Body pages. The recovery log has its own delete. */
export async function deleteBodyDataAction(): Promise<ActionResult<BodyDoc>> {
  const { username } = await validateIdentity();
  const doc = await readBody(username).catch(() => emptyDoc());
  const keys = [
    ...doc.nights.map((n) => `body-sleep:${n.date}`),
    ...doc.moves.map((m) => `body-move:${m.id}`),
    ...doc.checks.map((c) => `body-check:${c.date}`),
  ];
  return change(() => emptyDoc(), (owner) => removeActivity(owner, keys));
}
