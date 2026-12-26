/** Per-user Mastery data. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { PATH_NAMESPACES } from "../../lib/store";
import type { MasteryDoc } from "../types";
import { normalizeDoc } from "./mastery";

export async function readMastery(username: string): Promise<MasteryDoc> {
  return normalizeDoc(await readUserData<unknown>(username, PATH_NAMESPACES.mastery, null));
}

export async function updateMastery(username: string, change: (doc: MasteryDoc) => MasteryDoc): Promise<MasteryDoc> {
  const next = await updateUserData<unknown>(username, PATH_NAMESPACES.mastery, null, (stored) => change(normalizeDoc(stored)));
  return next as MasteryDoc;
}
