/** Server Action for the Ask assistant. */
"use server";

import { engineAction, getEnginePair, runEngine } from "../../shared/run";
import { getMemoryForCurrentUser } from "../../memory/store";
import { AnswerSchema, ASK_INSTRUCTIONS, AskInputSchema, type AskInput } from "../lib/ask";

export async function askAssistantAction(input: AskInput) {
  return engineAction("assistant", async () => {
    const parsed = AskInputSchema.safeParse(input);
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check your question.");
    const { question, history } = parsed.data;
    const pair = await getEnginePair();
    const { mistakes } = await getMemoryForCurrentUser();
    return runEngine(pair, {
      instructions: ASK_INSTRUCTIONS,
      sections: [
        {
          label: "Recent mistakes (help with these if relevant)",
          value: mistakes.slice(0, 5).map((item) => `${item.wrong} -> ${item.right}`).join("\n"),
        },
        {
          label: "Earlier in this session",
          value: history.map((item) => `Q: ${item.question}\nA: ${item.answer}`).join("\n"),
        },
        { label: "Question", value: question },
      ],
      schema: AnswerSchema,
      toolName: "answer_learner",
      toolDescription: "Answer the learner with a short answer and useful phrases.",
    });
  });
}
