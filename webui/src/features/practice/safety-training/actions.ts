/** Server Actions for the course tracker. The owner always comes from validateIdentity(). */
"use server";

import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { updateUserData } from "@/features/user-data/lib/user-data-store";
import { CourseInput, MAX_RECORDS, normalizeRecords, type CourseRecord } from "./lib/records";

export type CourseResult = { ok: true; records: CourseRecord[] } | { ok: false; error: string };

const NAMESPACE = "safety-training";
const activityKey = (id: string) => `safety-course:${id}`;

async function change(username: string, apply: (current: CourseRecord[]) => CourseRecord[]) {
  return normalizeRecords(await updateUserData<unknown>(username, NAMESPACE, [], (stored) => apply(normalizeRecords(stored))));
}

export async function addCourseAction(input: CourseInput): Promise<CourseResult> {
  try {
    const { username } = await validateIdentity();
    const parsed = CourseInput.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Give the course a name and a date." };
    const record = { ...parsed.data, id: crypto.randomUUID() };
    let full = false;
    const records = await change(username, (current) => {
      full = current.length >= MAX_RECORDS;
      return full ? current : [record, ...current];
    });
    if (full) return { ok: false, error: "The list is full. Delete old entries first." };
    if (record.attended) {
      await recordActivity(username, [
        { key: activityKey(record.id), day: record.date, at: null, source: "practice", area: "body", proof: "self", label: "Safety course attended" },
      ]);
    }
    return { ok: true, records };
  } catch (error) {
    console.warn("[safety-training]", error instanceof Error ? error.message : error);
    return { ok: false, error: "Could not save the course." };
  }
}

export async function deleteCourseAction(id: string): Promise<CourseResult> {
  try {
    const { username } = await validateIdentity();
    const records = await change(username, (current) => current.filter((r) => r.id !== id));
    await removeActivity(username, [activityKey(String(id))]);
    return { ok: true, records };
  } catch (error) {
    console.warn("[safety-training]", error instanceof Error ? error.message : error);
    return { ok: false, error: "Could not delete the course." };
  }
}
