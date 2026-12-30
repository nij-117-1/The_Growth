// src/features/linguistic/sentence-of-the-day/actions/practise.ts
/**
 * Server Action: marks a stored sentence as said from memory today. Only the date and the
 * sentence text come from the browser; the record is found under the signed-in user's own store.
 * Errors are returned, not thrown, so the message reaches the learner.
 */
"use server";

import { PractiseRunSchema, type PractiseRunValues, type SentenceActionResult } from "../types";
import { markSentencePractisedForCurrentUser } from "../lib/history";
import { resolveToday } from "../lib/format";

export async function markSentencePractisedAction(
  input: PractiseRunValues
): Promise<SentenceActionResult> {
  const check = PractiseRunSchema.safeParse(input);
  if (!check.success) {
    return { ok: false, error: "That sentence could not be marked. Reload the page and try again." };
  }
  try {
    const today = resolveToday(check.data.today, new Date());
    const marked = await markSentencePractisedForCurrentUser(
      { date: check.data.date, targetSentence: check.data.target_sentence },
      today
    );
    if (!marked) {
      return { ok: false, error: "This sentence is no longer saved. Reload the page to see your list." };
    }
    return { ok: true, data: marked };
  } catch (error) {
    console.error("[sentence-of-the-day] Could not mark the sentence:", error);
    return { ok: false, error: "Could not save your progress. Try again." };
  }
}
