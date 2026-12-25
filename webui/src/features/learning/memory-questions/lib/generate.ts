// src/features/learning/memory-questions/lib/generate.ts
/**
 * Server-only model call that writes active-recall question and answer pairs
 * from the learner's content. Uses the shared structured runner, so the model
 * must answer through one forced tool call.
 */
import "server-only";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import { GeneratedQuestionsSchema, type GeneratedQuestions } from "../types";

const INSTRUCTIONS = `You write quiz questions for active recall. The learner reads the content once and will be quizzed later, so each question must test one specific fact from it.

Write each question:
- Ask about one fact, term, or relationship in the content. Do not combine several facts into one question.
- Make it answerable from the content alone. Do not ask about things the content does not state.
- Keep each answer short: one or two sentences, stated plainly.
- Make every question different. Do not repeat a fact or reword the same question.
- Write every question in the type named under "Question type". For fill in the blank, put one blank (___) where the key term goes and give that term as the answer. For true or false, state a claim and make the answer "True" or "False" with the reason. For a type you do not know, follow its wording.

Return exactly the number of questions requested under "Number of questions".`;

const AUTO_MIN = 3;
const AUTO_MAX = 8;

export async function generateMemoryQuestions(input: {
  content: string;
  count: number | null;
  questionType: string;
}): Promise<GeneratedQuestions> {
  const requested = input.count === null ? `Choose between ${AUTO_MIN} and ${AUTO_MAX}, whichever covers the main facts` : String(input.count);
  const limit = input.count ?? AUTO_MAX;
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const result = await runStructured({
    client,
    modelName,
    instructions: INSTRUCTIONS,
    sections: [
      { label: "Content", value: input.content },
      { label: "Number of questions", value: requested },
      { label: "Question type", value: input.questionType },
    ],
    schema: GeneratedQuestionsSchema,
    toolName: "return_memory_questions",
    toolDescription: "Return the requested question and answer pairs.",
    temperature: 0.4,
  });
  if (!result.ok) throw new Error(result.error);
  return { questions: result.data.questions.slice(0, limit) };
}
