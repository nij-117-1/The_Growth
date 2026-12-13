// src/features/linguistic/word-of-the-day/actions/generate.ts
/**
 * Server Action for the Word of the Day (replaces POST /linguistic/word_of_the_day/).
 * Fetches a linguistically rich "Word of the Day" based on the provided
 * language, proficiency, theme, and instructions.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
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
  const values = check.data;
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
      { label: "User proficiency", value: values.proficiency },
      { label: "Thematic focus", value: values.theme },
      { label: "Seed", value: `fixed_seed_${now.getDate()}` },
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
