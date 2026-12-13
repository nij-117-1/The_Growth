// src/features/linguistic/sentence-of-the-day/actions/generate.ts
/**
 * Server Action for the Sentence of the Day (replaces POST /linguistic/sentence_of_the_day/).
 * Fetches the daily featured sentence with linguistic and cultural nuances.
 * The seed is the local date plus the target language, so the sentence is stable for a day.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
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
  const values = check.data;
  const today = localDate(new Date());

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: sentenceInstructions,
    sections: [
      { label: "Date", value: today },
      { label: "Target language", value: values.target_language },
      { label: "Native language", value: values.native_language },
      { label: "Context setting", value: values.context_setting },
      { label: "Complexity level", value: values.complexity_level },
      { label: "Seed", value: `${today}_${values.target_language}` },
    ],
    schema: sentenceOutputSchema,
    toolName: SENTENCE_TOOL_NAME,
    toolDescription: SENTENCE_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);

  return { date: today, ...result.data };
}
