/** Finished sessions and today's AI steps. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { PATH_NAMESPACES } from "../../lib/store";
import type { TodayDoc } from "../types";
import { normalizeTodayDoc } from "./plan";

export async function readToday(username: string): Promise<TodayDoc> {
  return normalizeTodayDoc(await readUserData<unknown>(username, PATH_NAMESPACES.today, null));
}

export async function updateToday(username: string, change: (doc: TodayDoc) => TodayDoc): Promise<void> {
  await updateUserData<unknown>(username, PATH_NAMESPACES.today, null, (stored) => change(normalizeTodayDoc(stored)));
}
