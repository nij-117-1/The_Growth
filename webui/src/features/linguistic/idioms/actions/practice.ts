// src/features/linguistic/idioms/actions/practice.ts
/**
 * Server Action for practising an idiom. The learner writes one sentence that
 * uses the idiom; the model says whether it is used correctly and gives a
 * natural version. The feedback language comes from the learner's saved pair.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import {
  IdiomPracticeFormSchema,
  type ActionOutcome,
  type IdiomPracticeFormValues,
  type IdiomPracticeResponse,
} from "../types";
import {
  IDIOM_PRACTICE_TOOL_DESCRIPTION,
  IDIOM_PRACTICE_TOOL_NAME,
  idiomPracticeInstructions,
  idiomPracticeOutputSchema,
} from "../lib/prompt";

const TEMPERATURE = 0.3;

export async function idiomPracticeAction(
  input: IdiomPracticeFormValues
): Promise<ActionOutcome<IdiomPracticeResponse>> {
  const check = IdiomPracticeFormSchema.safeParse(input);
  if (!check.success) {
    return { ok: false, error: check.error.issues.map((i) => i.message).join(", ") };
  }
  const pair = await getChosenLanguagePairForCurrentUser();

  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const result = await runStructured({
    client,
    modelName,
    instructions: idiomPracticeInstructions,
    sections: [
      { label: "Target language", value: check.data.target_language || pair.targetLanguage },
      { label: "Native language (for feedback)", value: pair.nativeLanguage },
      { label: "Idiom", value: check.data.idiom_in_target_language },
      { label: "Meaning", value: check.data.figurative_meaning },
      { label: "Learner's sentence", value: check.data.user_sentence },
    ],
    schema: idiomPracticeOutputSchema,
    toolName: IDIOM_PRACTICE_TOOL_NAME,
    toolDescription: IDIOM_PRACTICE_TOOL_DESCRIPTION,
    temperature: TEMPERATURE,
  });
  if (!result.ok) return { ok: false, error: result.error };
  return { ok: true, data: result.data };
}
