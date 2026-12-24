/**
 * Server Action for the Translator. Translates between the learner's two languages, in either
 * direction. Errors are returned, not thrown, so their message survives a production build.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { choiceText } from "@/lib/random-choice";
import { TranslationFormSchema, type TranslationFormValues, type TranslationResponse } from "../types";
import {
  TRANSLATOR_TOOL_DESCRIPTION,
  TRANSLATOR_TOOL_NAME,
  translatorInstructions,
  translatorOutputSchema,
} from "../lib/prompt";
import { directionLanguages } from "../lib/direction";

const TEMPERATURE = 0.4;

export type TranslatorActionResult = { ok: true; data: TranslationResponse } | { ok: false; error: string };

export async function translatorProcessAction(input: TranslationFormValues): Promise<TranslatorActionResult> {
  const check = TranslationFormSchema.safeParse(input);
  if (!check.success) {
    return { ok: false, error: check.error.issues.map((issue) => issue.message).join(" ") };
  }
  const values = check.data;
  try {
    const pair = await getChosenLanguagePairForCurrentUser();
    const { from, to } = directionLanguages(values.direction, pair);
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: translatorInstructions,
      sections: [
        { label: "Text to translate", value: values.text_to_translate },
        { label: "Source language", value: from },
        { label: "Target language", value: to },
        { label: "Study language", value: pair.targetLanguage },
        { label: "Learner's language", value: pair.nativeLanguage },
        { label: "Tone", value: choiceText(values.tone, "Choose the tone that suits the text and its context.") },
        { label: "Reference material", value: values.reference_material },
        { label: "Custom instructions", value: values.custom_instructions },
      ],
      schema: translatorOutputSchema,
      toolName: TRANSLATOR_TOOL_NAME,
      toolDescription: TRANSLATOR_TOOL_DESCRIPTION,
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    if (!result.data.translated_text.trim()) {
      return { ok: false, error: "No translation came back. Please try again." };
    }
    return {
      ok: true,
      data: {
        ...result.data,
        key_phrases: result.data.key_phrases.slice(0, 6),
        source_text: values.text_to_translate,
        source_language: from,
        target_language: to,
        direction: values.direction,
        request_key: "",
      },
    };
  } catch (error) {
    console.error("[translator] request failed:", error);
    return { ok: false, error: error instanceof Error ? error.message : "Translation failed. Please try again." };
  }
}
