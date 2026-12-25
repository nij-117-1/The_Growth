// src/features/learning/arxiv/lib/paper-chat.ts
/**
 * Server-only AI step for chatting with one paper. The model answers only from the
 * excerpts it is given, and says so when the paper does not cover the question.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/learning/lib/structured";
import type { ChatMessage } from "../types";

/** About 15k tokens of paper text per question. Chosen to fit common model context sizes. */
export const CONTEXT_BUDGET_CHARS = 60_000;
const HISTORY_TURNS = 6;

const INSTRUCTIONS = `You answer questions about one research paper for a learner.

Answer only from the paper excerpts and the earlier chat. If the excerpts do not contain the answer, say so plainly and suggest which section might help. Do not add outside facts.
Name the section (its heading) when you rely on it. Quote short phrases only when they help.
Explain technical terms in plain language. Use Markdown.`;

const answerSchema = z.object({ answer: z.string() });

export type AnswerOutcome = { ok: true; answer: string } | { ok: false; error: string };

function formatHistory(messages: readonly ChatMessage[]): string {
  const recent = messages.slice(-HISTORY_TURNS * 2);
  if (recent.length === 0) return "No earlier questions.";
  return recent.map((m) => `${m.role}: ${m.content.slice(0, 1200)}`).join("\n");
}

export async function answerFromPaper(input: {
  title: string;
  question: string;
  excerpts: string;
  history: readonly ChatMessage[];
  note?: string;
}): Promise<AnswerOutcome> {
  try {
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: INSTRUCTIONS,
      sections: [
        { label: "Paper", value: input.title },
        { label: "Excerpts from the paper", value: input.excerpts },
        { label: "Note about the excerpts", value: input.note },
        { label: "Earlier chat", value: formatHistory(input.history) },
        { label: "Question", value: input.question },
      ],
      schema: answerSchema,
      toolName: "answer_paper_question",
      toolDescription: "Return the answer to the question, based only on the paper excerpts.",
      temperature: 0.3,
    });
    if (!result.ok) return { ok: false, error: result.error };
    return { ok: true, answer: result.data.answer };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "The answer could not be made." };
  }
}
