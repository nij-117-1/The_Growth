/** Server Actions for calm moments, self-ratings, notes and bounce-backs. No AI is involved. */
"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import type { ActionResult } from "../../types";
import { bounceSchema, momentSchema, noteSchema, ratingSchema, type BounceInput, type Inner, type InnerKind, type MomentInput } from "../lib/calm";
import { updateInner } from "../lib/inner-store";

const FAILED = "Could not save. Your answers are kept. Try again.";

async function log(username: string, key: string, label: string) {
  const now = new Date();
  await recordActivity(username, [{ key, day: dateKey(now), at: now.toISOString(), source: "gym", area: "discipline", proof: "self", label }]);
}

async function add<K extends InnerKind>(kind: K, schema: z.ZodType, input: unknown, label: string | null): Promise<ActionResult<Inner[K][number]>> {
  try {
    const identity = await validateIdentity();
    const parsed = schema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Fill in the needed answers first." };
    const fields = { ...(parsed.data as object), id: randomUUID(), createdAt: new Date().toISOString() };
    const saved = (kind === "bounces" ? { ...fields, result: null, triedAt: null } : fields) as Inner[K][number];
    await updateInner(identity.username, (data) => {
      // One self-rating a month: a second one replaces it.
      const rest = data[kind].filter((item) => kind !== "ratings" || item.createdAt.slice(0, 7) !== fields.createdAt.slice(0, 7));
      return { ...data, [kind]: [saved, ...rest] } as Inner;
    });
    if (label) await log(identity.username, `${kind}:${fields.id}`, label);
    return { ok: true, data: saved };
  } catch {
    return { ok: false, error: FAILED };
  }
}

export async function saveMomentAction(input: MomentInput) {
  return add("moments", momentSchema, input, "Two-minute calm");
}
export async function saveRatingAction(input: { scores: number[] }) {
  return add("ratings", ratingSchema, input, null);
}
export async function saveNoteAction(input: { text: string }) {
  return add("notes", noteSchema, input, "Weekly noticing");
}
export async function saveBounceAction(input: BounceInput) {
  return add("bounces", bounceSchema, input, null);
}

/** Records how the retry went. Trying is what counts. */
export async function tryBounceAction(id: string, result: string): Promise<ActionResult<{ result: string; triedAt: string }>> {
  try {
    const identity = await validateIdentity();
    const parsed = z.string().trim().max(1000).safeParse(result);
    if (!parsed.success) return { ok: false, error: "Keep it under 1000 characters." };
    const tried = { result: parsed.data, triedAt: new Date().toISOString() };
    let found = false;
    await updateInner(identity.username, (data) => ({
      ...data,
      bounces: data.bounces.map((item) => {
        if (item.id !== id) return item;
        found = true;
        return { ...item, ...tried };
      }),
    }));
    if (!found) return { ok: false, error: "That entry no longer exists." };
    await log(identity.username, `bounces:${id}`, "Tried again");
    return { ok: true, data: tried };
  } catch {
    return { ok: false, error: FAILED };
  }
}

/** Deletes one record, or every record of a kind when id is null. */
export async function deleteInnerAction(kind: InnerKind, id: string | null): Promise<ActionResult<null>> {
  try {
    const identity = await validateIdentity();
    const which = z.enum(["moments", "ratings", "notes", "bounces"]).parse(kind);
    let gone: string[] = [];
    await updateInner(identity.username, (data) => {
      gone = data[which].filter((item) => id === null || item.id === id).map((item) => `${which}:${item.id}`);
      return { ...data, [which]: id === null ? [] : data[which].filter((item) => item.id !== id) };
    });
    await removeActivity(identity.username, gone);
    return { ok: true, data: null };
  } catch {
    return { ok: false, error: "Could not delete. Try again." };
  }
}

/** A finished stress sort or ten-minute wait. Nothing the person wrote is sent here. */
export async function recordDrillAction(drill: "stress" | "wait"): Promise<void> {
  const identity = await validateIdentity();
  const which = z.enum(["stress", "wait"]).parse(drill);
  await log(identity.username, `drill:${which}:${randomUUID()}`, which === "stress" ? "Stress sort" : "Waited before acting");
}
