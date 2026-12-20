// src/features/learning/tutor-chat/actions/chat.ts
/**
 * Server Action for one Tutor Chat turn. Generates a personalized tutor reply
 * and an educational breakdown, using the signed-in user's model profile. The
 * caller passes the growing chat history with every turn. Port of the Python
 * TutorBot signature.
 */
"use server";

import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  TutorChatRequestSchema,
  type ChatMessage,
  type TutorChatRequest,
  type TutorChatResponse,
} from "../types";
import { parseOrThrow } from "../lib/parse";

export interface TutorChatTurnInput {
  master_topic: string;
  additional_context?: string;
  chat_history: ChatMessage[];
  user_input: string;
}

const TEMPERATURE = 0.4;

const instructions = `You are an expert Tutor. Your goal is to help the user master a specific topic.
Review the master topic, respect the additional context, and consider the previous chat history
to provide a personalized learning experience.

Break down complex concepts into digestible titles and descriptions.

Fields you receive:
- Master topic: the main subject the user wants to learn.
- Additional context: the user's background, goals, or learning style constraints.
- Chat history: the record of previous interactions, to maintain continuity.
- Student message: the current question or message from the student.

Fields you write:
- tutor_response: a supportive, conversational response to the student.
- educational_breakdown: a list of concepts related to the current turn. Each item has a
  "title" (the name of the concept or sub-topic) and a "description" (a clear, educational
  explanation or detail).`;

const tutorChatSchema = z.object({
  tutor_response: z.string(),
  educational_breakdown: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
    })
  ),
});

/**
 * Only the most recent messages are sent to the model. The full transcript
 * stays in the UI and in the stored session.
 */
const HISTORY_WINDOW = 20;

/**
 * Flattens the most recent history into one line, as the Python signature did,
 * and says so when older turns were left out.
 */
function formatHistory(history: ChatMessage[]): string {
  if (history.length === 0) return "No previous interaction.";
  const recent = history.slice(-HISTORY_WINDOW);
  const omitted = history.length - recent.length;
  const flattened = recent.map((message) => `${message.role}: ${message.content}`).join(" | ");
  return omitted > 0
    ? `[Earlier turns are not included: ${omitted} older message(s) omitted.] ${flattened}`
    : flattened;
}

export async function tutorChatAction(
  input: TutorChatTurnInput
): Promise<TutorChatResponse> {
  parseOrThrow(TutorChatRequestSchema, input, "Invalid tutor chat request");

  const payload: TutorChatRequest = {
    master_topic: input.master_topic,
    user_input: input.user_input,
    chat_history: input.chat_history,
    ...(input.additional_context?.trim()
      ? { additional_context: input.additional_context.trim() }
      : {}),
  };
  parseOrThrow(TutorChatRequestSchema, payload, "Invalid tutor chat payload");

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions,
    sections: [
      { label: "Master topic", value: payload.master_topic },
      { label: "Additional context", value: payload.additional_context },
      { label: "Chat history", value: formatHistory(payload.chat_history) },
      { label: "Student message", value: payload.user_input },
    ],
    schema: tutorChatSchema,
    toolName: "answer_tutor_turn",
    toolDescription:
      "Return the tutor's reply to the student and the educational breakdown of this turn.",
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new Error(result.error);

  return {
    tutor_response: result.data.tutor_response,
    educational_breakdown: result.data.educational_breakdown,
    status: "success",
  };
}
