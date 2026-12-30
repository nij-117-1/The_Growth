// src/features/linguistic/sentence-of-the-day/actions/generate.ts
/**
 * Server Action for the Sentence of the Day.
 * The sentence is generated once per day and option set and stored per user (lib/history.ts),
 * so a refresh or a second submit on the same day returns the same sentence.
 * Errors are returned, not thrown: thrown messages are hidden from the client in production.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { ProfileError } from "@/features/linguistic/language-profiles/lib/profiles";
import { choiceText } from "@/lib/random-choice";
import { SentenceRunSchema, type SentenceActionResult, type SentenceRunValues } from "../types";
import {
  SENTENCE_TOOL_DESCRIPTION,
  SENTENCE_TOOL_NAME,
  sentenceInstructions,
  sentenceOutputSchema,
} from "../lib/prompt";
import { findStoredSentence, getSentenceHistoryForCurrentUser, storeSentence } from "../lib/history";
import { resolveToday } from "../lib/format";

const TEMPERATURE = 0.7;

export async function sentenceOfTheDayAction(
  input: SentenceRunValues
): Promise<SentenceActionResult> {
  const check = SentenceRunSchema.safeParse(input);
  if (!check.success) {
    return { ok: false, error: "Those options are not valid. Reset the form and try again." };
  }
  try {
    // The languages come from the learner's saved pair, never from the browser.
    const pair = await getChosenLanguagePairForCurrentUser();
    const { context_setting, complexity_level } = check.data;
    const today = resolveToday(check.data.today, new Date());
    const keyParts = {
      date: today,
      targetLanguage: pair.targetLanguage,
      nativeLanguage: pair.nativeLanguage,
      contextSetting: context_setting,
      complexityLevel: complexity_level,
    };

    // Same day, same pair and choices: return the stored sentence. A damaged store must not
    // block the feature, so a read failure only loses the "same sentence" promise.
    try {
      const stored = await findStoredSentence(keyParts);
      if (stored) return { ok: true, data: stored };
    } catch (error) {
      console.error("[sentence-of-the-day] Could not read stored sentences:", error);
    }

    const given = await getSentenceHistoryForCurrentUser()
      .then((entries) =>
        entries
          .filter((entry) => entry.target_language === pair.targetLanguage)
          .slice(0, 30)
          .map((entry) => entry.target_sentence),
      )
      .catch(() => []);

    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: sentenceInstructions,
      sections: [
        { label: "Date", value: today },
        { label: "Target language", value: pair.targetLanguage },
        { label: "Native language", value: pair.nativeLanguage },
        {
          label: "Context setting",
          value: choiceText(context_setting, "Random: choose any context that suits the sentence."),
        },
        {
          label: "Complexity level",
          value: choiceText(complexity_level, "Random: choose a level that suits the sentence."),
        },
        { label: "Seed", value: `${today}_${pair.targetLanguage}` },
        { label: "Learner's goal", value: pair.goal },
        { label: "Sentences already given", value: given.join("\n") },
      ],
      schema: sentenceOutputSchema,
      toolName: SENTENCE_TOOL_NAME,
      toolDescription: SENTENCE_TOOL_DESCRIPTION,
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };

    const response = {
      ...result.data,
      date: today,
      target_language: pair.targetLanguage,
      context_setting,
      complexity_level,
      practised_on: "",
    };
    try {
      return { ok: true, data: await storeSentence(keyParts, response) };
    } catch (error) {
      console.error("[sentence-of-the-day] Could not store the sentence:", error);
      return { ok: true, data: response };
    }
  } catch (error) {
    if (error instanceof ProfileError) return { ok: false, error: error.message };
    console.error("[sentence-of-the-day] Request failed:", error);
    return { ok: false, error: "Could not get a sentence. Check your AI settings and try again." };
  }
}
