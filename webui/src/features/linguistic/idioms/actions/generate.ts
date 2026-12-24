// src/features/linguistic/idioms/actions/generate.ts
/**
 * Server Action for the Idioms lesson (replaces POST /linguistic/idioms/generate).
 * Generates an idiomatic expression lesson based on linguistic parameters.
 * A fresh rotation seed is generated when the user leaves the seed blank.
 * Idioms the learner already saved are passed as "avoid" so they do not repeat.
 */
"use server";

import { z } from "zod";
import { newSeed } from "@/lib/seed";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { choiceText } from "@/lib/random-choice";
import {
  IdiomFormSchema,
  MAX_AVOID,
  type ActionOutcome,
  type IdiomGenerateInput,
  type IdiomLesson,
} from "../types";
import {
  IDIOM_TOOL_DESCRIPTION,
  IDIOM_TOOL_NAME,
  idiomInstructions,
  idiomOutputSchema,
} from "../lib/prompt";

const TEMPERATURE = 0.7;
// One over-long or surplus entry must not throw away the whole list.
const AvoidSchema = z
  .array(z.string().trim().transform((idiom) => idiom.slice(0, 200)))
  .transform((list) => list.filter(Boolean).slice(0, MAX_AVOID));

export async function idiomGenerateAction(
  input: IdiomGenerateInput
): Promise<ActionOutcome<IdiomLesson>> {
  const check = IdiomFormSchema.safeParse(input);
  if (!check.success) {
    return { ok: false, error: check.error.issues.map((i) => i.message).join(", ") };
  }
  const avoid = AvoidSchema.safeParse(input.avoid_idioms ?? []);
  const avoidList = avoid.success ? avoid.data : [];

  // The languages come from the learner's saved pair, never from the browser.
  const pair = await getChosenLanguagePairForCurrentUser();
  const values = {
    ...check.data,
    target_language: pair.targetLanguage,
    native_language: pair.nativeLanguage,
  };

  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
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
      { label: "Seed", value: values.seed || newSeed("rotation") },
      { label: "Custom user request", value: values.custom_user_request },
      {
        label: "Idioms to avoid (already saved by the learner)",
        value: avoidList.length > 0 ? avoidList.join("; ") : undefined,
      },
    ],
    schema: idiomOutputSchema,
    toolName: IDIOM_TOOL_NAME,
    toolDescription: IDIOM_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) return { ok: false, error: result.error };
  return {
    ok: true,
    data: {
      ...result.data,
      target_language: values.target_language,
      native_language: values.native_language,
    },
  };
}
