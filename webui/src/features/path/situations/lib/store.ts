/** Saved feedback only; the chat is never stored. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { PATH_NAMESPACES } from "../../lib/store";
import type { SavedFeedback } from "../types";
import { normalizeSaved } from "./situations";

export async function readSaved(username: string): Promise<SavedFeedback[]> {
  return normalizeSaved(await readUserData<unknown>(username, PATH_NAMESPACES.situations, []));
}

export async function updateSaved(username: string, change: (list: SavedFeedback[]) => SavedFeedback[]): Promise<void> {
  await updateUserData<unknown>(username, PATH_NAMESPACES.situations, [], (stored) => change(normalizeSaved(stored)));
}
