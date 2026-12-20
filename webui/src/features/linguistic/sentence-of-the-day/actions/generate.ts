// src/features/linguistic/sentence-of-the-day/actions/generate.ts
/**
 * Server Action for the Sentence of the Day (replaces POST /linguistic/sentence_of_the_day/).
 * Fetches the daily featured sentence with linguistic and cultural nuances.
 * The sentence is generated once per day and option set and stored per user (lib/history.ts),
 * so a refresh or a second submit on the same day returns the same sentence.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { choiceText } from "@/lib/random-choice";
import {
  SentenceFormSchema,
  type SentenceFormValues,
  type SentenceResponse,
} from "../types";
import {
  SENTENCE_TOOL_DESCRIPTION,
  SENTENCE_TOOL_NAME,
  sentenceInstructions,
  sentenceOutputSchema,
} from "../lib/prompt";
import { findStoredSentence, storeSentence } from "../lib/history";

const TEMPERATURE = 0.7;

/** Server-local calendar date as YYYY-MM-DD, matching Python's datetime.now().strftime. */
function localDate(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export async function sentenceOfTheDayAction(
  input: SentenceFormValues
): Promise<SentenceResponse> {
  const check = SentenceFormSchema.safeParse(input);
  if (!check.success) {
    throw new Error(
      `Invalid sentence of the day request: ${check.error.issues.map((i) => i.message).join(", ")}`
    );
  }
  // The languages come from the learner's saved pair, never from the browser.
  const pair = await getChosenLanguagePairForCurrentUser();
  const values = {
    ...check.data,
    target_language: pair.targetLanguage,
    native_language: pair.nativeLanguage,
  };
  const today = localDate(new Date());
  const keyParts = {
    date: today,
    targetLanguage: values.target_language,
    nativeLanguage: values.native_language,
    contextSetting: values.context_setting,
    complexityLevel: values.complexity_level,
  };

  // Same day, same pair and choices: return the stored sentence, so the daily pick is stable.
  const stored = await findStoredSentence(keyParts);
  if (stored) return stored;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: sentenceInstructions,
    sections: [
      { label: "Date", value: today },
      { label: "Target language", value: values.target_language },
      { label: "Native language", value: values.native_language },
      {
        label: "Context setting",
        value: choiceText(values.context_setting, "Random: choose any context that suits the sentence."),
      },
      {
        label: "Complexity level",
        value: choiceText(values.complexity_level, "Random: choose a level that suits the sentence."),
      },
      { label: "Seed", value: `${today}_${values.target_language}` },
    ],
    schema: sentenceOutputSchema,
    toolName: SENTENCE_TOOL_NAME,
    toolDescription: SENTENCE_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);

  const response: SentenceResponse = {
    date: today,
    target_language: values.target_language,
    ...result.data,
  };
  await storeSentence(keyParts, response);
  return response;
}
