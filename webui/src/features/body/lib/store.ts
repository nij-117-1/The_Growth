/** Per-user storage. The username must come from validateIdentity(). */
import "server-only";
import { updateDayLogs } from "@/features/path/lib/store";
import { isEmptyLog, saveLog } from "@/features/path/recovery/lib/recovery";
import type { DayLog } from "@/features/path/types";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { BodyDoc } from "../types";
import { normalizeBody } from "./body";

const NAMESPACE = "body";

export async function readBody(username: string): Promise<BodyDoc> {
  return normalizeBody(await readUserData<unknown>(username, NAMESPACE, null));
}

export async function updateBody(username: string, change: (doc: BodyDoc) => BodyDoc): Promise<BodyDoc> {
  const stored = await updateUserData<unknown>(username, NAMESPACE, null, (current) => change(normalizeBody(current)));
  return normalizeBody(stored);
}

const BLANK: Omit<DayLog, "date"> = { sleepHours: null, soreness: null, energy: null, stress: null, sessionMinutes: null, effort: null, pain: false, note: "" };

/**
 * Copies a fact into the recovery log of that day, so it is typed once.
 * Never throws: the main save has already happened.
 */
export async function patchDayLog(username: string, date: string, today: string, patch: (log: DayLog) => Partial<DayLog>): Promise<void> {
  try {
    await updateDayLogs(username, (logs) => {
      const found = logs.find((log) => log.date === date) ?? { ...BLANK, date };
      return saveLog(logs, { ...found, ...patch(found) }, today);
    });
  } catch (error) {
    console.error("[body] Could not update the recovery log:", error);
  }
}

/** Takes back the sleep copied into the recovery log for a day, when that night is deleted. Never throws. */
export async function clearDaySleep(username: string, date: string, today: string): Promise<void> {
  try {
    await updateDayLogs(username, (logs) => {
      const found = logs.find((log) => log.date === date);
      if (!found) return logs;
      const next = { ...found, sleepHours: null };
      return isEmptyLog(next) ? logs.filter((log) => log.date !== date) : saveLog(logs, next, today);
    });
  } catch (error) {
    console.error("[body] Could not update the recovery log:", error);
  }
}

/** Adds (or with a negative number takes back) training minutes on a day. */
export async function addTrainingMinutes(username: string, date: string, today: string, minutes: number): Promise<void> {
  if (!minutes) return;
  await patchDayLog(username, date, today, (log) => ({ sessionMinutes: Math.min(1440, Math.max(0, (log.sessionMinutes ?? 0) + minutes)) || null }));
}
