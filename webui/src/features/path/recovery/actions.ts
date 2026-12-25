/** Server Actions for Body and recovery. The owner comes from validateIdentity(). Nothing is sent to an AI. */
"use server";

import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { updateDayLogs } from "../lib/store";
import type { ActionResult, DayLog } from "../types";
import { dateProblem, DayLogSchema, isEmptyLog, readableLogs, saveLog } from "./lib/recovery";

async function change(update: (logs: DayLog[]) => DayLog[]): Promise<ActionResult<DayLog[]>> {
  const { username } = await validateIdentity();
  try {
    const logs = await updateDayLogs(username, update);
    revalidatePath("/path/recovery");
    return { ok: true, data: readableLogs(logs) };
  } catch (error) {
    console.error("[path/recovery] Could not write the log:", error);
    return { ok: false, error: "That could not be saved. Please try again." };
  }
}

export async function saveDayLogAction(input: unknown): Promise<ActionResult<DayLog[]>> {
  const parsed = DayLogSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the values." };
  const log = parsed.data;
  if (isEmptyLog(log)) return { ok: false, error: "Fill in at least one thing first." };
  const today = dateKey(new Date());
  const problem = dateProblem(log.date, today);
  if (problem) return { ok: false, error: problem };
  return change((logs) => saveLog(logs, log, today));
}

export async function deleteDayLogAction(date: string): Promise<ActionResult<DayLog[]>> {
  return change((logs) => logs.filter((log) => log.date !== String(date)));
}

export async function deleteAllDayLogsAction(): Promise<ActionResult<DayLog[]>> {
  return change(() => []);
}
