/**
 * Server Action for the Poet Engine: a word's meaning, origin, a short poem, and its translation.
 * Errors are returned, not thrown, so the message still reaches the user in production.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { choiceText, resolveChoice } from "@/lib/random-choice";
import { newSeed } from "@/lib/seed";
import { ConceptFormSchema, type ConceptActionResult, type ConceptFormValues } from "../types";
import { poeticStyleOptions } from "../lib/options";
import {
  POET_TOOL_DESCRIPTION,
  POET_TOOL_NAME,
  poetInstructions,
  poetOutputSchema,
} from "../lib/prompt";

const TEMPERATURE = 0.7;

export async function poetExplainAction(input: ConceptFormValues): Promise<ConceptActionResult> {
  const check = ConceptFormSchema.safeParse(input);
  if (!check.success) {
    return { ok: false, error: check.error.issues.map((issue) => issue.message).join(". ") };
  }
  const values = check.data;

  try {
    // The languages come from the learner's saved pair, never from the browser.
    const pair = await getChosenLanguagePairForCurrentUser();
    // Random becomes one real form here, so the result can say which form it is.
    const style = resolveChoice(values.poetic_style, poeticStyleOptions);

    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: poetInstructions,
      sections: [
        { label: "Target language", value: pair.targetLanguage },
        { label: "Native language", value: pair.nativeLanguage },
        { label: "Concept word", value: values.concept_word },
        { label: "Poetic style", value: style },
        { label: "User mood", value: choiceText(values.user_mood, "Let the word decide.") },
        { label: "Seed", value: newSeed("poet") },
        { label: "User custom instruction", value: values.user_custom_instruction },
      ],
      schema: poetOutputSchema,
      toolName: POET_TOOL_NAME,
      toolDescription: POET_TOOL_DESCRIPTION,
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };

    return {
      ok: true,
      data: {
        ...result.data,
        target_language: pair.targetLanguage,
        native_language: pair.nativeLanguage,
        poetic_style: style,
      },
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "The AI request failed. Please try again.",
    };
  }
}
