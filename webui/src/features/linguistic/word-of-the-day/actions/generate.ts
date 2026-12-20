// src/features/linguistic/word-of-the-day/actions/generate.ts
/**
 * Server Action for the Word of the Day (replaces POST /linguistic/word_of_the_day/).
 * Fetches a linguistically rich "Word of the Day" based on the provided
 * language, proficiency, theme, and instructions.
 *
 * "Of the day" means stable: the same settings on the same day return the same
 * word from the per-user cache. Only a new day or changed settings call the model.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { choiceText } from "@/lib/random-choice";
import { WotdFormSchema, type WotdFormValues, type WotdResponse } from "../types";
import {
  WOTD_TOOL_DESCRIPTION,
  WOTD_TOOL_NAME,
  wotdInstructions,
  wotdOutputSchema,
} from "../lib/prompt";
import { localDateString } from "../lib/format";
import { findTodaysWord, saveTodaysWord, settingsKey } from "../lib/daily-store";

const TEMPERATURE = 0.7;

export async function wotdGenerateAction(
  input: WotdFormValues
): Promise<WotdResponse> {
  const check = WotdFormSchema.safeParse(input);
  if (!check.success) {
    throw new Error(
      `Invalid word of the day request: ${check.error.issues.map((i) => i.message).join(", ")}`
    );
  }
  // The languages come from the learner's saved pair, never from the browser.
  const pair = await getChosenLanguagePairForCurrentUser();
  const values = {
    ...check.data,
    target_language: pair.targetLanguage,
    native_language: pair.nativeLanguage,
  };
  // The browser sends its local date; fall back to the server clock only if it is missing.
  const today = check.data.today ?? localDateString(new Date());
  const key = settingsKey(values);

  // Same settings today: return the saved word, so the "word of the day" does not change on each click.
  try {
    const saved = await findTodaysWord(today, key);
    if (saved) return saved;
  } catch (error) {
    // A damaged cache file must not block the feature; generate a fresh word instead.
    console.error("[word-of-the-day] Could not read today's saved word:", error);
  }

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: wotdInstructions,
    sections: [
      { label: "Date", value: today },
      { label: "Target language", value: values.target_language },
      { label: "Native language", value: values.native_language },
      {
        label: "Word type",
        value: choiceText(values.proficiency, "Random: choose a word type that suits the theme."),
      },
      {
        label: "Thematic focus",
        value: choiceText(values.theme, "Random: choose a theme with a rich word behind it."),
      },
      { label: "Seed", value: `wotd_${today}_${values.target_language}` },
      { label: "User custom instructions", value: values.custom_instructions },
    ],
    schema: wotdOutputSchema,
    toolName: WOTD_TOOL_NAME,
    toolDescription: WOTD_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);

  const word: WotdResponse = {
    ...result.data,
    date: today,
    target_language: values.target_language,
  };
  try {
    await saveTodaysWord(today, key, word);
  } catch (error) {
    // The word is still shown; it just will not be the same on a later click today.
    console.error("[word-of-the-day] Could not save today's word:", error);
  }
  return word;
}
