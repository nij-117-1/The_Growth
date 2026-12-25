/** Per-user storage for My Words. Server-only. */
import "server-only";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { readWords } from "./words";
import type { SavedWord } from "../types";

const NAMESPACE = "linguistic-words";

export async function getWordsForCurrentUser(): Promise<SavedWord[]> {
  const identity = await getCurrentIdentity();
  return readWords(await readUserData<unknown>(identity.username, NAMESPACE, []));
}

export async function updateWordsForCurrentUser(change: (words: SavedWord[]) => SavedWord[]): Promise<SavedWord[]> {
  const identity = await getCurrentIdentity();
  const saved = await updateUserData<unknown>(identity.username, NAMESPACE, [], (raw) => change(readWords(raw)));
  return readWords(saved);
}
