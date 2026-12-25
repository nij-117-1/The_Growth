/** Server Action for Politeness. */
"use server";

import { UserFacingError } from "@/lib/action-result";
import { recordPractice } from "@/features/linguistic/memory/store";
import { engineAction, getEnginePair, runEngine } from "@/features/linguistic/shared/run";
import { POLITENESS_INSTRUCTIONS, PolitenessFormSchema, PolitenessSchema, type PolitenessForm } from "../lib/politeness";

export async function comparePolitenessAction(input: PolitenessForm) {
  return engineAction("politeness", async () => {
    const form = PolitenessFormSchema.safeParse(input);
    if (!form.success) throw new UserFacingError(form.error.issues[0].message);
    const pair = await getEnginePair();
    const data = await runEngine(pair, {
      instructions: POLITENESS_INSTRUCTIONS,
      sections: [
        { label: "Thing to say", value: form.data.say },
        { label: "Situation", value: form.data.situation },
      ],
      schema: PolitenessSchema,
      toolName: "compare_politeness",
      toolDescription: "Say one thing to a friend, a stranger and a manager.",
      temperature: 0.3,
    });
    // Memory is a bonus: a failed write must not lose the answer.
    await recordPractice({ activity: "politeness", topic: form.data.say.slice(0, 200) }).catch((error) => console.error("[linguistic:politeness]", error));
    return { ...data, targetLanguage: pair.targetLanguage, nativeLanguage: pair.nativeLanguage };
  });
}
