/** Saves for the people tools. Log labels are fixed: nothing the person wrote goes to the activity log. */
"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import type { ActionResult } from "@/features/gym/types";
import {
  addDays, habitsOf, HISTORY_ITEMS, HISTORY_KINDS, mergeById, outcomeSchema, planSchema, promiseInput,
  type History, type HistoryKind, type Plan, type PlanInput, type Promised, type SavedTalk,
} from "./lib/model";
import { plans, promises, readHistory, talks, updateHistory } from "./lib/store";

const id = z.string().min(1).max(64);
const today = () => dateKey(new Date());

async function run<T>(work: (username: string) => Promise<T>): Promise<ActionResult<T>> {
  try {
    const { username } = await validateIdentity();
    return { ok: true, data: await work(username) };
  } catch (error) {
    return { ok: false, error: error instanceof z.ZodError ? "Check what you typed and try again." : "Could not save. Your text is kept. Try again." };
  }
}

const logged = (username: string, key: string, label: string, source: "tools" | "gym" = "tools") =>
  recordActivity(username, [{ key, day: today(), at: new Date().toISOString(), source, area: "people", proof: "self", label }]);

/* Plans */
export async function savePlanAction(input: PlanInput, planId?: string) {
  return run(async (username) => {
    const data = planSchema.parse(input);
    const key = planId ? id.parse(planId) : null;
    const fresh: Plan = { ...data, id: randomUUID(), createdDay: today(), doneDay: null, outcome: "" };
    await plans.update(username, (list) =>
      key && list.some((p) => p.id === key) ? list.map((p) => (p.id === key ? { ...p, ...data } : p)) : [fresh, ...list],
    );
    return plans.read(username);
  });
}

/** "I had the talk", with what happened. */
export async function finishPlanAction(input: { id: string; note: string }) {
  return run(async (username) => {
    const data = outcomeSchema.parse(input);
    await plans.update(username, (list) => list.map((p) => (p.id === data.id ? { ...p, doneDay: p.doneDay ?? today(), outcome: data.note } : p)));
    await logged(username, `tools:hard-talk:${data.id}`, "Had a hard conversation");
    return plans.read(username);
  });
}

/** "Not yet": ask again in two days. */
export async function postponePlanAction(planId: string) {
  return run(async (username) => {
    const key = id.parse(planId);
    await plans.update(username, (list) => list.map((p) => (p.id === key ? { ...p, doneDay: null, followUpDay: addDays(today(), 2) } : p)));
    await removeActivity(username, [`tools:hard-talk:${key}`]);
    return plans.read(username);
  });
}

export async function deletePlanAction(planId: string) {
  return run(async (username) => {
    const key = id.parse(planId);
    await plans.update(username, (list) => list.filter((p) => p.id !== key));
    await removeActivity(username, [`tools:hard-talk:${key}`]);
    return plans.read(username);
  });
}

/** A follow-up for one line from conversation feedback. */
export async function planTryAction(who: string, line: string) {
  return savePlanAction({
    about: `Try this with my ${z.string().max(30).parse(who)}`,
    calm: "",
    them: "",
    say: line.slice(0, 600),
    agree: "",
    followUpDay: addDays(today(), 2),
  });
}

/* Feedback saved from Everyday Conversations */
const talkSave = z.object({
  who: z.string().max(30),
  wentWell: z.string().max(600),
  tryInstead: z.string().max(600),
  sayThis: z.string().max(600),
  /** Used only to work out the habits, then dropped. */
  yourLines: z.array(z.string().max(800)).max(8),
});

export async function saveTalkAction(input: z.input<typeof talkSave>) {
  return run(async (username) => {
    const { yourLines, ...feedback } = talkSave.parse(input);
    const record: SavedTalk = { ...feedback, id: randomUUID(), habits: habitsOf(yourLines), createdDay: today() };
    await talks.update(username, (list) => [record, ...list]);
    return talks.read(username);
  });
}

export async function deleteTalkAction(talkId: string) {
  return run(async (username) => {
    const key = id.parse(talkId);
    await talks.update(username, (list) => list.filter((t) => t.id !== key));
    return talks.read(username);
  });
}

/* Promises */
export async function addPromiseAction(text: string) {
  return run(async (username) => {
    const data = promiseInput.parse({ text });
    const item: Promised = { ...data, id: randomUUID(), createdDay: today(), checkedDay: today(), status: "open" };
    await promises.update(username, (list) => [item, ...list]);
    return promises.read(username);
  });
}

/** "open" means still working on it: check again in a week. */
export async function checkPromiseAction(promiseId: string, status: Promised["status"]) {
  return run(async (username) => {
    const key = id.parse(promiseId);
    const next = z.enum(["open", "kept", "missed"]).parse(status);
    await promises.update(username, (list) => list.map((p) => (p.id === key ? { ...p, status: next, checkedDay: today() } : p)));
    if (next === "kept") await logged(username, `tools:promise:${key}`, "Kept a promise");
    else await removeActivity(username, [`tools:promise:${key}`]);
    return promises.read(username);
  });
}

export async function deletePromiseAction(promiseId: string) {
  return run(async (username) => {
    const key = id.parse(promiseId);
    await promises.update(username, (list) => list.filter((p) => p.id !== key));
    await removeActivity(username, [`tools:promise:${key}`]);
    return promises.read(username);
  });
}

/* Opt-in result history for Negotiation and Executive EQ */
const kindSchema = z.enum(HISTORY_KINDS);
const newest = (item: { id: string }) => String((item as { endedAt?: string; at?: string }).endedAt ?? (item as { at?: string }).at ?? "");
const parseItems = (kind: HistoryKind, items: unknown) => z.array(HISTORY_ITEMS[kind] as z.ZodType<{ id: string }>).max(100).parse(items);

export async function loadHistoryAction(kind: HistoryKind): Promise<ActionResult<History<{ id: string }>>> {
  return run((username) => readHistory(username, kindSchema.parse(kind)));
}

/** Turning saving on uploads this device's list. Turning it off deletes the account copy. */
export async function setHistorySavingAction(kind: HistoryKind, on: boolean, local: unknown[]) {
  return run((username) => {
    const key = kindSchema.parse(kind);
    const items = z.boolean().parse(on) ? parseItems(key, local) : [];
    return updateHistory(username, key, (h) => (on ? { on: true, items: mergeById(h.items, items, newest) } : { on: false, items: [] }));
  });
}

/** Does nothing when the person has not turned saving on. */
export async function addHistoryAction(kind: HistoryKind, item: unknown) {
  return run((username) => {
    const key = kindSchema.parse(kind);
    const [record] = parseItems(key, [item]);
    return updateHistory(username, key, (h) => (h.on ? { ...h, items: mergeById([record], h.items, newest) } : h));
  });
}

export async function clearHistoryAction(kind: HistoryKind, itemId?: string) {
  return run((username) => {
    const key = kindSchema.parse(kind);
    const only = itemId === undefined ? null : id.parse(itemId);
    return updateHistory(username, key, (h) => ({ ...h, items: only ? h.items.filter((i) => i.id !== only) : [] }));
  });
}
