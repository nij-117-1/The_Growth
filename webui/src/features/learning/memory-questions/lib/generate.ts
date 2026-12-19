// src/features/learning/memory-questions/lib/generate.ts
/**
 * Server-only model call that writes active-recall question and answer pairs
 * from the learner's content. Uses the shared structured runner, so the model
 * must answer through one forced tool call.
 */
import "server-only";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { GeneratedQuestionsSchema, type GeneratedQuestions } from "../types";

const INSTRUCTIONS = `You write quiz questions for active recall. The learner reads the content once and will be quizzed later, so each question must test one specific fact from it.

Write each question:
- Ask about one fact, term, or relationship in the content. Do not combine several facts into one question.
- Make it answerable from the content alone. Do not ask about things the content does not state.
- Keep each answer short: one or two sentences, stated plainly.
- Make every question different. Do not repeat a fact or reword the same question.

Return exactly the number of questions requested under "Number of questions".`;

export async function generateMemoryQuestions(input: { content: string; count: number }): Promise<GeneratedQuestions> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: INSTRUCTIONS,
    sections: [
      { label: "Content", value: input.content },
      { label: "Number of questions", value: String(input.count) },
    ],
    schema: GeneratedQuestionsSchema,
    toolName: "return_memory_questions",
    toolDescription: "Return the requested question and answer pairs.",
    temperature: 0.4,
  });
  if (!result.ok) throw new Error(result.error);
  return { questions: result.data.questions.slice(0, input.count) };
}
