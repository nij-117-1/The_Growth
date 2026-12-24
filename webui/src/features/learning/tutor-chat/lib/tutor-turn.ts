// src/features/learning/tutor-chat/lib/tutor-turn.ts
/**
 * One Tutor Chat turn: a reply plus a concept breakdown, from the signed-in
 * user's model profile. Server-only, and only reached through the session actions.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import type { ChatMessage, EducationalBreakdown } from "../types";

interface TurnInput {
  masterTopic: string;
  additionalContext: string;
  /** Messages before the current one. */
  history: ChatMessage[];
  userInput: string;
}

const TEMPERATURE = 0.4;
/** Only recent messages are sent to the model. The full transcript stays stored. */
const HISTORY_WINDOW = 20;

const instructions = `You are an expert tutor helping one student master one topic over many turns.

How to reply:
- Answer the student's message first, then explain why. Keep it conversational and focused, usually under 250 words.
- Fit the student's background and goals from "Additional context". Build on what was already covered instead of repeating it.
- Use Markdown (short paragraphs, lists, code blocks, $...$ for maths). Do not use headings or horizontal rules.
- If the student is wrong, say so kindly and correct it. If you are not sure of a fact, say so.
- If asked to be quizzed, ask one question at a time and wait. When the student answers, grade it, explain, then offer the next.
- Unless you are waiting on a quiz answer, end with one short question or a suggested next step.
- If the message is far from the master topic, answer briefly and steer back.

Fields you write:
- tutor_response: the reply.
- educational_breakdown: 0 to 4 key concepts from this turn, each with a short "title" and a one to three sentence "description" that stands on its own for revision. Empty when the turn teaches nothing new.`;

const schema = z.object({
  tutor_response: z.string(),
  educational_breakdown: z.array(z.object({ title: z.string(), description: z.string() })),
});

function formatHistory(history: ChatMessage[]): string {
  if (history.length === 0) return "No previous interaction.";
  const recent = history.slice(-HISTORY_WINDOW);
  const omitted = history.length - recent.length;
  const lines = recent
    .map((message) => `${message.role === "user" ? "Student" : "Tutor"}: ${message.content}`)
    .join("\n\n");
  return omitted > 0 ? `[${omitted} earlier message(s) are not included.]\n\n${lines}` : lines;
}

export async function runTutorTurn(
  input: TurnInput
): Promise<{ reply: string; breakdown: EducationalBreakdown[] }> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions,
    sections: [
      { label: "Master topic", value: input.masterTopic },
      { label: "Additional context", value: input.additionalContext },
      { label: "Chat history", value: formatHistory(input.history) },
      { label: "Student message", value: input.userInput },
    ],
    schema,
    toolName: "answer_tutor_turn",
    toolDescription: "Return the tutor's reply to the student and the key concepts of this turn.",
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);
  return { reply: result.data.tutor_response, breakdown: result.data.educational_breakdown };
}
