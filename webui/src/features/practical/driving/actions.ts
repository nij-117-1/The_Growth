"use server";

import { randomUUID } from "node:crypto";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { addDays, dateKey } from "@/features/tools/tasks/lib/dates";
import { MAX_DRIVES, driveSchema, type Drive, type DriveInput } from "./log";

const NAMESPACE = "driving-log";
type Result = { ok: true; data: Drive[] } | { ok: false; error: string };

export async function listDrivesAction(): Promise<Drive[]> {
  const { username } = await validateIdentity();
  return readUserData<Drive[]>(username, NAMESPACE, []);
}

async function change(username: string, apply: (list: Drive[]) => Drive[]): Promise<Result> {
  try {
    return { ok: true, data: await updateUserData<Drive[]>(username, NAMESPACE, [], apply) };
  } catch (error) {
    console.error("[driving-log] could not save:", error);
    return { ok: false, error: "Could not save. Try again." };
  }
}

export async function addDriveAction(input: DriveInput): Promise<Result> {
  const { username } = await validateIdentity();
  const parsed = driveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  // One day of slack: the person's time zone may be ahead of the server.
  if (parsed.data.day > dateKey(addDays(new Date(), 1))) return { ok: false, error: "The date is in the future." };
  const drive: Drive = { ...parsed.data, id: randomUUID() };
  const result = await change(username, (list) => {
    if (list.length >= MAX_DRIVES) throw new Error("full");
    return [drive, ...list].sort((a, b) => b.day.localeCompare(a.day));
  });
  if (result.ok) {
    await recordActivity(username, [{ key: `tools:drive:${drive.id}`, day: drive.day, at: null, source: "tools", area: "life", proof: "self", label: "Driving practice", minutes: drive.minutes }]);
  }
  return result;
}

export async function confirmDriveAction(id: string, confirmed: boolean): Promise<Result> {
  const { username } = await validateIdentity();
  return change(username, (list) => list.map((drive) => (drive.id === id ? { ...drive, confirmed: Boolean(confirmed) } : drive)));
}

export async function deleteDriveAction(id: string): Promise<Result> {
  const { username } = await validateIdentity();
  const result = await change(username, (list) => list.filter((drive) => drive.id !== id));
  if (result.ok) await removeActivity(username, [`tools:drive:${String(id).slice(0, 64)}`]);
  return result;
}
