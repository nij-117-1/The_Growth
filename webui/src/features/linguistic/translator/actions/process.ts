// src/features/linguistic/translator/actions/process.ts
/**
 * Server Action for the Translator (replaces POST /linguistic/translator/process).
 * Processes a contextual translation, keeping tone and terminology consistent.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  TranslationFormSchema,
  type TranslationFormValues,
  type TranslationResponse,
} from "../types";
import {
  TRANSLATOR_TOOL_DESCRIPTION,
  TRANSLATOR_TOOL_NAME,
  translatorInstructions,
  translatorOutputSchema,
} from "../lib/prompt";

const TEMPERATURE = 0.7;

export async function translatorProcessAction(
  input: TranslationFormValues
): Promise<TranslationResponse> {
  const check = TranslationFormSchema.safeParse(input);
  if (!check.success) {
    throw new Error(
      `Invalid translation request: ${check.error.issues.map((i) => i.message).join(", ")}`
    );
  }
  const values = check.data;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: translatorInstructions,
    sections: [
      { label: "Text to translate", value: values.text_to_translate },
      { label: "Source language", value: values.source_language },
      { label: "Target language", value: values.target_language },
      { label: "Tone", value: values.tone },
      { label: "Reference material", value: values.reference_material },
      { label: "Custom instructions", value: values.custom_instructions },
    ],
    schema: translatorOutputSchema,
    toolName: TRANSLATOR_TOOL_NAME,
    toolDescription: TRANSLATOR_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}
