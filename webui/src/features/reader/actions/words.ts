"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { updateWordsForCurrentUser } from "@/features/linguistic/words/lib/words-store";
import { addWords } from "@/features/linguistic/words/lib/words";

const input = z.object({ text: z.string().trim().min(1).max(80), meaning: z.string().trim().min(1).max(500) });

/** Puts a word from a book into My Words, under the language being learned. */
export async function saveReaderWordAction(text: string, meaning: string): Promise<{ ok: true; language: string } | { ok: false; error: string }> {
  await validateIdentity();
  try {
    const word = input.parse({ text, meaning });
    const { targetLanguage } = await getChosenLanguagePairForCurrentUser();
    await updateWordsForCurrentUser((words) => addWords(words, [{ ...word, language: targetLanguage, source: "engine" }], new Date(), randomUUID));
    return { ok: true, language: targetLanguage };
  } catch (error) {
    console.error("[reader] save word", error);
    return { ok: false, error: "Could not save the word. Check that a language pair is chosen in Linguistic." };
  }
}
