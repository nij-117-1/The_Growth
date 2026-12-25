/**
 * Server Actions for Task of the Day. The owner always comes from validateIdentity(), and every
 * read and write is scoped to the active master subject. Each action returns fresh page data.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { recordActivity } from "@/features/activity-log/lib/store";
import { skillRisk } from "@/features/master-subject/lib/risk";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { resolveToday } from "../practice-log/lib/data";
import { readSessions, updateSessions } from "../practice-log/lib/store";
import { LIMITS as LOG_LIMITS } from "../practice-log/types";
import { loadTaskData } from "./lib/data";
import { generateOptions } from "./lib/generate";
import { readState, updateState } from "./lib/store";
import { hasRedFlag, RED_FLAG_MESSAGE } from "../martial-arts/lib/plan";
import { asksAboutPain, basicOptions, checkForm, checkPain, SHARP_PAIN_MESSAGE, startTask, supervisedOptions, withdrawOpen } from "./lib/tasks";
import { FEELS, LIMITS, type Direction, type Feel, type Pain, type TaskForm, type TaskResult } from "./types";

const NO_SUBJECT = "Choose a master subject first from the Learning page.";
const GONE = "That task is no longer there. Reload the page.";

class Refused extends Error {}

/** Runs one change for the signed-in user's active subject and returns fresh data. */
async function act(clientToday: unknown, fallback: string, run?: (ctx: Awaited<ReturnType<typeof context>>) => Promise<void>): Promise<TaskResult> {
  try {
    const ctx = await context(clientToday);
    await run?.(ctx);
    return { ok: true, data: await loadTaskData(ctx.username, clientToday) };
  } catch (error) {
    if (error instanceof Refused) return { ok: false, error: error.message };
    console.warn("[daily-task]", error instanceof Error ? error.message : error);
    return { ok: false, error: fallback };
  }
}

async function context(clientToday: unknown) {
  const { username } = await validateIdentity();
  return { username, scope: await getMasterSubjectScope(username), today: resolveToday(clientToday) };
}

/** Rejects a missing answer, and withdraws today's unfinished task on sharp pain. */
async function guardPain({ username, scope, today }: Awaited<ReturnType<typeof context>>, raw: Pain): Promise<Pain> {
  if (!scope.subject) throw new Refused(NO_SUBJECT);
  if (!asksAboutPain(scope.subject.kind)) return { level: "none", where: "" };
  const pain = checkPain(raw);
  if (!pain) throw new Refused("Say whether you have any pain today.");
  const redFlag = hasRedFlag(pain.where);
  if (redFlag || pain.level === "sharp") {
    await updateState(username, scope, (s) => ({ ...s, offer: null, history: withdrawOpen(s.history, today) }));
    throw new Refused(redFlag ? RED_FLAG_MESSAGE : SHARP_PAIN_MESSAGE);
  }
  return pain;
}

export async function loadTaskAction(clientToday?: string): Promise<TaskResult> {
  return act(clientToday, "Could not load your task.");
}

export async function makeChoicesAction(
  formInput: TaskForm,
  painInput: Pain,
  adjust: { taskId: string; direction: Direction } | null,
  clientToday?: string,
): Promise<TaskResult> {
  return act(clientToday, "Could not make today's choices.", async (ctx) => {
    const { username, scope, today } = ctx;
    const pain = await guardPain(ctx, painInput);
    const form = checkForm(formInput);
    if (!form) throw new Refused("Choose your level and time.");
    // Reporting pain withdraws an unfinished pain-free task first, even if what follows fails.
    await updateState(username, scope, (s) => ({
      ...s,
      form,
      offer: null,
      history: pain.level === "none" ? s.history : s.history.filter((t) => !(t.status === "open" && t.date === today && t.pain === "none")),
    }));
    const { history } = await readState(username, scope);
    const task = adjust ? history.find((t) => t.id === adjust.taskId) : undefined;
    if (adjust && (!task || (adjust.direction !== "harder" && adjust.direction !== "easier"))) throw new Refused(GONE);
    const kind = scope.subject!.kind;
    const { name, profile } = scope.subject!;
    const fixed = supervisedOptions(skillRisk(name, profile.goal), form.minutes);
    if (fixed) {
      if (adjust) throw new Refused("This skill has fixed dry-land tasks only. Practical steps need an instructor.");
      await updateState(username, scope, (s) => ({ ...s, offer: { date: today, pain: pain.level, source: "fixed", options: fixed } }));
      return;
    }
    const ai = await generateOptions({
      kind,
      form,
      pain,
      history,
      recent: await readSessions(username, scope),
      adjust: task && adjust ? { task, direction: adjust.direction } : undefined,
    });
    if (!ai && adjust) throw new Refused("The AI is not available, so this task cannot be changed. You can still repeat it.");
    const options = ai ?? basicOptions(scope.subject!.name, kind, form, pain, history);
    await updateState(username, scope, (s) => ({ ...s, offer: { date: today, pain: pain.level, source: ai ? "ai" : "basic", options } }));
  });
}

export async function chooseTaskAction(optionId: string, painInput: Pain, clientToday?: string): Promise<TaskResult> {
  return act(clientToday, "Could not save your choice.", async (ctx) => {
    const pain = await guardPain(ctx, painInput);
    await updateState(ctx.username, ctx.scope, (s) => {
      const option = s.offer?.date === ctx.today ? s.offer.options.find((o) => o.id === optionId) : undefined;
      if (!option || !s.offer) throw new Refused("Those choices have expired. Get new ones.");
      if (pain.level !== "none" && s.offer.pain === "none") throw new Refused("You reported pain. Get new choices first.");
      return { ...s, offer: null, history: startTask(s.history, option, crypto.randomUUID(), ctx.today, s.offer.pain) };
    });
  });
}

export async function repeatTaskAction(taskId: string, painInput: Pain, clientToday?: string): Promise<TaskResult> {
  return act(clientToday, "Could not repeat the task.", async (ctx) => {
    const pain = await guardPain(ctx, painInput);
    await updateState(ctx.username, ctx.scope, (s) => {
      const task = s.history.find((t) => t.id === taskId);
      if (!task) throw new Refused(GONE);
      if (pain.level !== "none" && task.pain === "none") throw new Refused("You reported pain. Get new, gentler choices instead.");
      const { id, kind, title, why, steps, selfCheck, minutes } = task;
      const option = { id, kind, title, why, steps, selfCheck, minutes };
      return { ...s, offer: null, history: startTask(s.history, option, crypto.randomUUID(), ctx.today, task.pain) };
    });
  });
}

export async function finishTaskAction(
  input: { taskId: string; status: "done" | "skipped"; feel: Feel | null; note: string },
  clientToday?: string,
): Promise<TaskResult> {
  return act(clientToday, "Could not save the task.", async ({ username, scope }) => {
    if (!scope.subject) throw new Refused(NO_SUBJECT);
    const { taskId, status } = input ?? {};
    const feel = FEELS.find((f) => f === input?.feel);
    if (status !== "done" && status !== "skipped") throw new Refused(GONE);
    if (status === "done" && !feel) throw new Refused("Say how it felt: easy, right or hard.");
    const task = (await readState(username, scope)).history.find((t) => t.id === taskId);
    if (!task) throw new Refused(GONE);
    if (task.status !== "open") return;
    const note = typeof input.note === "string" ? input.note.trim().slice(0, LIMITS.note) : "";

    if (status === "done" && feel) {
      // Written first, under a fixed id: a retry or double tap cannot add a second entry.
      const sessionId = `daily-${task.id}`;
      const now = new Date().toISOString();
      await updateSessions(username, scope, (current) => {
        if (current.some((s) => s.id === sessionId)) return current;
        if (current.length >= LOG_LIMITS.maxSessionsPerSubject) throw new Refused("Your practice log is full. Delete old entries first.");
        const pain = task.pain === "none" ? "" : `Pain before practice: ${task.pain}.`;
        return [
          ...current,
          {
            id: sessionId,
            date: task.date,
            subject: scope.subject!.name.slice(0, LOG_LIMITS.subject),
            minutes: task.minutes,
            focus: task.title.slice(0, LOG_LIMITS.focus),
            type: scope.subject!.kind === "knowledge" ? "study" : "drill",
            // The log needs an effort number; it is taken from the easy/right/hard answer.
            effort: { easy: 3, right: 5, hard: 8 }[feel],
            feel: 3,
            notes: [pain, `Task felt ${feel}.`, note].filter(Boolean).join(" ").slice(0, LOG_LIMITS.notes),
            createdAt: now,
            updatedAt: now,
          },
        ];
      });
    }
    if (status === "done") {
      const area = { physical: "body", mixed: "body", creative: "craft", knowledge: "knowledge" } as const;
      await recordActivity(username, [
        { key: `daily-task:${task.id}`, day: task.date, at: new Date().toISOString(), source: "practice", area: area[scope.subject.kind], proof: "self", label: "Task of the Day" },
      ]);
    }
    await updateState(username, scope, (s) => ({
      ...s,
      history: s.history.map((t) =>
        t.id === taskId && t.status === "open" ? { ...t, status, ...(status === "done" ? { feel } : {}), ...(note ? { note } : {}) } : t,
      ),
    }));
  });
}
