// src/features/gym/edge/actions.ts
/** Server Actions for The Edge. The owner comes from validateIdentity(). The server keeps the clock. */
"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import type { ActionResult } from "../types";
import { barFor, closeBar, LIMITS, nextLevel, scoreChecks, secondsBetween, type Line, type Rule } from "./lib/ladder";
import { readLines, updateLines } from "./lib/store";

export type LineView = Line & { secondsLeft: number };

const view = (line: Line): LineView => ({
  ...line,
  secondsLeft: line.open ? Math.max(0, barFor(line.open.level).seconds - secondsBetween(line.open.startedAt, new Date().toISOString())) : 0,
});

const fail = (error: unknown): { ok: false; error: string } => ({
  ok: false,
  error: error instanceof Error ? error.message : "Request failed.",
});

/** Applies a change to one line and returns it. Throwing inside writes nothing. */
async function change(username: string, id: string, apply: (line: Line) => Line): Promise<LineView> {
  let saved: Line | undefined;
  await updateLines(username, (lines) =>
    lines.map((line) => {
      if (line.id !== id) return line;
      saved = apply(line);
      return saved;
    }),
  );
  if (!saved) throw new Error("That line no longer exists.");
  return view(saved);
}

async function findLine(username: string, id: string): Promise<Line> {
  const line = (await readLines(username)).find((item) => item.id === id);
  if (!line) throw new Error("That line no longer exists.");
  return line;
}

export async function listLinesAction(): Promise<ActionResult<LineView[]>> {
  try {
    const { username } = await validateIdentity();
    return { ok: true, data: (await readLines(username)).map(view) };
  } catch (error) {
    return fail(error);
  }
}

export async function addLineAction(name: string): Promise<ActionResult<LineView>> {
  try {
    const { username } = await validateIdentity();
    const clean = String(name).trim().slice(0, LIMITS.name);
    if (!clean) return { ok: false, error: "Name the skill first." };
    const line: Line = { id: randomUUID(), name: clean, proven: 0, open: null, history: [] };
    await updateLines(username, (lines) => {
      if (lines.length >= LIMITS.lines) throw new Error(`You can keep ${LIMITS.lines} lines. Remove one first.`);
      return [line, ...lines];
    });
    return { ok: true, data: view(line) };
  } catch (error) {
    return fail(error);
  }
}

export async function removeLineAction(id: string): Promise<ActionResult<null>> {
  try {
    const { username } = await validateIdentity();
    await updateLines(username, (lines) => lines.filter((line) => line.id !== id));
    return { ok: true, data: null };
  } catch (error) {
    return fail(error);
  }
}

const taskSchema = z.object({ task: z.string().describe("The task only, under 80 words. No answer, no hints, no rules about time or length.") });

/** Writes the task and starts the clock. */
export async function startBarAction(id: string, call: boolean): Promise<ActionResult<LineView>> {
  try {
    const { username } = await validateIdentity();
    const line = await findLine(username, id);
    if (line.open) return { ok: true, data: view(line) };
    const level = nextLevel(line);
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: `You write one task that is answered by typing, to push a person's skill. Difficulty level ${level} of 10: the higher the level, the harder the subject or situation. Make it concrete and different from the earlier tasks. It must be answerable without looking anything up.`,
      sections: [
        { label: "Skill", value: line.name },
        { label: "Earlier tasks", value: line.history.slice(0, 5).map((item) => item.task).join("\n---\n") },
        { label: "Variety seed", value: randomUUID() },
      ],
      schema: taskSchema,
      toolName: "give_task",
      toolDescription: "Return the task.",
      temperature: 0.9,
    });
    if (!result.ok) return result;
    const task = result.data.task.slice(0, LIMITS.task);
    return {
      ok: true,
      data: await change(username, id, (current) =>
        current.open
          ? current
          : { ...current, open: { level, call: Boolean(call), task, startedAt: new Date().toISOString(), submittedAt: null, response: "" } },
      ),
    };
  } catch (error) {
    return fail(error);
  }
}

const verdictSchema = z.object({
  checks: z.array(
    z.object({
      id: z.string().describe("The rule id, copied exactly."),
      note: z.string().describe("The evidence from the answer, in one sentence. Write this before deciding."),
      met: z.boolean().describe("True only if the answer clearly meets the rule."),
    }),
  ),
});

async function judge(skill: string, task: string, response: string, rules: Rule[]) {
  const { client, modelName } = await getLlmForCurrentUser();
  return runStructured({
    client,
    modelName,
    instructions: "You are a strict, fair judge. Check the answer against each rule separately. Judge only what is written. Do not reward effort or length. When in doubt, the rule is not met. Say what was missing in plain, kind words.",
    sections: [
      { label: "Skill", value: skill },
      { label: "Task", value: task },
      { label: "Rules", value: rules.map((item) => `${item.id}: ${item.label}`).join("\n") },
      { label: "Answer", value: response },
    ],
    schema: verdictSchema,
    toolName: "give_verdict",
    toolDescription: "Return a verdict for every rule.",
    temperature: 0,
  });
}

/** Judges the open bar. The first submit fixes the answer and the time taken. */
export async function submitBarAction(id: string, response: string): Promise<ActionResult<LineView>> {
  try {
    const { username } = await validateIdentity();
    const text = String(response).trim().slice(0, LIMITS.response);
    const locked = await change(username, id, (line) => {
      if (!line.open) throw new Error("There is no open bar. Reload the page.");
      if (line.open.submittedAt) return line;
      if (!text) throw new Error("Write your answer first.");
      return { ...line, open: { ...line.open, response: text, submittedAt: new Date().toISOString() } };
    });
    const open = locked.open!;
    const bar = barFor(open.level);
    const result = await judge(locked.name, open.task, open.response, bar.rules);
    if (!result.ok) return result;
    const seconds = secondsBetween(open.startedAt, open.submittedAt!);
    const checks = scoreChecks(bar, seconds, open.response, result.data.checks);
    return {
      ok: true,
      data: await change(username, id, (line) =>
        line.open?.startedAt === open.startedAt ? closeBar(line, checks, new Date().toISOString()) : line,
      ),
    };
  } catch (error) {
    return fail(error);
  }
}

/** Giving up counts as a miss, so a hard task cannot be swapped for an easier one. */
export async function giveUpAction(id: string): Promise<ActionResult<LineView>> {
  try {
    const { username } = await validateIdentity();
    const data = await change(username, id, (line) =>
      closeBar(line, [{ id: "gave-up", label: "Finish the task.", met: false, note: "You stopped before sending." }], new Date().toISOString()),
    );
    return { ok: true, data };
  } catch (error) {
    return fail(error);
  }
}

/** Practice on the one rule that broke in the last miss. No clock, nothing saved. */
export async function drillAction(id: string, ruleId: string, response: string): Promise<ActionResult<{ met: boolean; note: string }>> {
  try {
    const { username } = await validateIdentity();
    const line = await findLine(username, id);
    const last = line.history[0];
    const broken = last?.checks.find((check) => check.id === ruleId && !check.met);
    const text = String(response).trim().slice(0, LIMITS.response);
    if (!last || !broken || !text) return { ok: false, error: "Write your new version first." };
    const result = await judge(line.name, last.task, text, [{ id: broken.id, label: broken.label }]);
    if (!result.ok) return result;
    const verdict = result.data.checks.find((check) => check.id === broken.id);
    return verdict ? { ok: true, data: { met: verdict.met, note: verdict.note } } : { ok: false, error: "The judge gave no verdict. Try again." };
  } catch (error) {
    return fail(error);
  }
}
