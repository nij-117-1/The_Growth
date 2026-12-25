// src/features/tools/food-diary/lib/store.ts
/** Per-user diary storage. The username must come from validateIdentity(). Server-only. */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { emptyDiary, parseDiary } from "./records";
import type { DiaryData } from "../types";

const NAMESPACE = "food.diary";

export async function readDiary(username: string): Promise<DiaryData> {
  const raw = await readUserData<unknown>(username, NAMESPACE, null);
  return raw === null ? emptyDiary() : parseDiary(raw);
}

/**
 * Read-modify-write under the file lock. If `change` throws, nothing is written.
 * A damaged file throws before `change` runs, so it is never overwritten.
 */
export async function updateDiary(username: string, change: (diary: DiaryData) => DiaryData): Promise<DiaryData> {
  const stored = await updateUserData<unknown>(username, NAMESPACE, null, (current) => {
    const diary = current === null ? emptyDiary() : parseDiary(current);
    return change(diary);
  });
  return parseDiary(stored);
}
