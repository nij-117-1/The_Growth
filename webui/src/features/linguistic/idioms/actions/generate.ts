// src/features/linguistic/idioms/actions/generate.ts
/**
 * Server Action for the Idioms lesson (replaces POST /linguistic/idioms/generate).
 * Generates an idiomatic expression lesson based on linguistic parameters.
 * A fresh rotation seed is generated when the user leaves the seed blank.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { choiceText } from "@/lib/random-choice";
import { IdiomFormSchema, type IdiomFormValues, type IdiomResponse } from "../types";
import {
  IDIOM_TOOL_DESCRIPTION,
  IDIOM_TOOL_NAME,
  idiomInstructions,
  idiomOutputSchema,
} from "../lib/prompt";

const TEMPERATURE = 0.7;

export async function idiomGenerateAction(
  input: IdiomFormValues
): Promise<IdiomResponse> {
  const check = IdiomFormSchema.safeParse(input);
  if (!check.success) {
    throw new Error(
      `Invalid idiom lesson request: ${check.error.issues.map((i) => i.message).join(", ")}`
    );
  }
  // The languages come from the learner's saved pair, never from the browser.
  const pair = await getChosenLanguagePairForCurrentUser();
  const values = {
    ...check.data,
    target_language: pair.targetLanguage,
    native_language: pair.nativeLanguage,
  };

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: idiomInstructions,
    sections: [
      { label: "Target language", value: values.target_language },
      { label: "User proficiency", value: values.user_proficiency },
      {
        label: "Theme or keyword",
        value: choiceText(values.theme_or_keyword, "Random: choose a theme that has a well-known idiom."),
      },
      { label: "Native language", value: values.native_language },
      { label: "Seed", value: values.seed || `rotation_${Date.now()}` },
      { label: "Custom user request", value: values.custom_user_request },
    ],
    schema: idiomOutputSchema,
    toolName: IDIOM_TOOL_NAME,
    toolDescription: IDIOM_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
