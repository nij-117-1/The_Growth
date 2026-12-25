/** Server Actions for Body and recovery. The owner comes from validateIdentity(). Nothing is sent to an AI. */
"use server";

import { revalidatePath } from "next/cache";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readDayLogs, updateDayLogs } from "../lib/store";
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
  const today = await getDeviceDay();
  const problem = dateProblem(log.date, today);
  if (problem) return { ok: false, error: problem };
  const result = await change((logs) => saveLog(logs, log, today));
  if (result.ok) {
    const { username } = await validateIdentity();
    const key = `body-log:${log.date}`;
    await recordActivity(username, [{ key, day: log.date, at: null, source: "path", area: "body", proof: "self", label: "Body check-in" }]);
  }
  return result;
}

export async function deleteDayLogAction(date: string): Promise<ActionResult<DayLog[]>> {
  const result = await change((logs) => logs.filter((log) => log.date !== String(date)));
  if (result.ok) await removeActivity((await validateIdentity()).username, [`body-log:${String(date)}`]);
  return result;
}

export async function deleteAllDayLogsAction(): Promise<ActionResult<DayLog[]>> {
  const { username } = await validateIdentity();
  const before = readableLogs(await readDayLogs(username).catch(() => []));
  const result = await change(() => []);
  if (result.ok) await removeActivity(username, before.map((log) => `body-log:${log.date}`));
  return result;
}
