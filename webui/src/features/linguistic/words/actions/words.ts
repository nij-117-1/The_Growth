/** Server Actions for My Words. Errors are returned as data, so their message reaches the browser. */
"use server";

import { randomUUID } from "node:crypto";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { logDone } from "@/features/practice/communication/log";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { updateWordsForCurrentUser, getWordsForCurrentUser } from "../lib/words-store";
import { addWords, answerWord, readWords } from "../lib/words";
import type { NewWord, SavedWord, WordResult } from "../types";

const idSchema = z.string().min(1).max(100);

async function attempt<T>(task: () => Promise<T>): Promise<WordResult<T>> {
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[words]", error);
    return { ok: false, error: error instanceof Error ? error.message : "Could not update your words. Try again." };
  }
}

export async function listWordsAction(): Promise<WordResult<SavedWord[]>> {
  return attempt(getWordsForCurrentUser);
}

export async function addWordsAction(words: NewWord[]): Promise<WordResult<SavedWord[]>> {
  return attempt(() =>
    updateWordsForCurrentUser((current) => addWords(current, words.slice(0, 500), new Date(), randomUUID)),
  );
}

export async function removeWordAction(id: string): Promise<WordResult<SavedWord[]>> {
  return attempt(() => {
    const target = idSchema.parse(id);
    return updateWordsForCurrentUser((current) => current.filter((word) => word.id !== target));
  });
}

/** Puts a removed word back with its review history. */
export async function restoreWordAction(word: SavedWord): Promise<WordResult<SavedWord[]>> {
  return attempt(async () => {
    const [clean] = readWords([word]);
    if (!clean) throw new Error("That word could not be restored.");
    return updateWordsForCurrentUser((current) =>
      current.some((item) => item.id === clean.id) ? current : [clean, ...current],
    );
  });
}

export async function answerWordAction(id: string, correct: boolean): Promise<WordResult<SavedWord[]>> {
  return attempt(async () => {
    const target = idSchema.parse(id);
    const words = await updateWordsForCurrentUser((current) => answerWord(current, target, correct === true, new Date()));
    const { username } = await validateIdentity();
    await logDone(username, `linguistic:words:${dateKey(new Date())}`, { source: "linguistic", area: "language", proof: "measured", label: "Word review" });
    return words;
  });
}
