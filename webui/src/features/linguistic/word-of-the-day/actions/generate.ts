// src/features/linguistic/word-of-the-day/actions/generate.ts
/**
 * Server Action for the Word of the Day (replaces POST /linguistic/word_of_the_day/).
 * Fetches a linguistically rich "Word of the Day" based on the provided
 * language, proficiency, theme, and instructions.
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

const TEMPERATURE = 0.7;

/** Server-local calendar date as YYYY-MM-DD, matching Python's datetime.now().strftime. */
function localDate(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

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
  const now = new Date();

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: wotdInstructions,
    sections: [
      { label: "Date", value: localDate(now) },
      { label: "Target language", value: values.target_language },
      { label: "Native language", value: values.native_language },
      {
        label: "User proficiency",
        value: choiceText(values.proficiency, "Random: choose a word type that suits the theme."),
      },
      {
        label: "Thematic focus",
        value: choiceText(values.theme, "Random: choose a theme with a rich word behind it."),
      },
      { label: "Seed", value: `wotd_${localDate(now)}_${values.target_language}` },
      { label: "User custom instructions", value: values.custom_instructions },
    ],
    schema: wotdOutputSchema,
    toolName: WOTD_TOOL_NAME,
    toolDescription: WOTD_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
