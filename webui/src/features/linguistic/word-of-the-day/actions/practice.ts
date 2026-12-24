/** Server Action: feedback on a sentence the learner wrote with today's word. Nothing is stored. */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import {
  PracticeFeedbackSchema,
  PracticeSchema,
  type ActionResult,
  type PracticeFeedback,
  type PracticeValues,
} from "../types";
import { PRACTICE_TOOL_DESCRIPTION, PRACTICE_TOOL_NAME, practiceInstructions } from "../lib/prompt";
import { userMessage } from "../lib/errors";

export async function wotdPracticeAction(
  input: PracticeValues & { target_language?: string }
): Promise<ActionResult<PracticeFeedback>> {
  const check = PracticeSchema.safeParse(input);
  if (!check.success) return { ok: false, error: check.error.issues[0].message };
  try {
    const pair = await getChosenLanguagePairForCurrentUser();
    // A past word keeps its own language, which may differ from the current pair.
    const target = input.target_language?.trim().slice(0, 100) || pair.targetLanguage;
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: practiceInstructions,
      sections: [
        { label: "Target language", value: target },
        { label: "Native language", value: pair.nativeLanguage },
        { label: "Word", value: check.data.word },
        { label: "Learner's sentence", value: check.data.sentence },
      ],
      schema: PracticeFeedbackSchema,
      toolName: PRACTICE_TOOL_NAME,
      toolDescription: PRACTICE_TOOL_DESCRIPTION,
      temperature: 0.2,
    });
    return result.ok ? { ok: true, data: result.data } : { ok: false, error: result.error };
  } catch (error) {
    return { ok: false, error: userMessage(error) };
  }
}
