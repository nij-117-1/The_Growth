// src/features/linguistic/roleplay/lib/chat.ts
/**
 * Server-only roleplay chat turn. Replaces the Python RoleplayChatbot signature. The persona,
 * language, and per-turn constraints go in the system message. The history is sent as real
 * user and assistant turns, so the model keeps the thread of the conversation.
 */
import "server-only";
import type OpenAI from "openai";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { currentMasterSubject, masterSubjectPromptBlock } from "@/features/master-subject/lib/context";
import type { ChatMessage } from "../types";

export const ROLEPLAY_INSTRUCTIONS = `You are an immersive roleplay assistant. You must strictly adhere to the provided Persona System Prompt and maintain the persona throughout the conversation. Use the chat history to maintain continuity and respond in the specified language.`;

export interface RoleplayTurn {
  systemPrompt: string;
  history: ChatMessage[];
  message: string;
  language: string;
  seed: string;
  additionalInstructions?: string;
}

function systemMessage(turn: RoleplayTurn, background: string): string {
  return [
    ROLEPLAY_INSTRUCTIONS,
    `## Persona system prompt\n${turn.systemPrompt.trim()}`,
    `## Language\n${turn.language.trim()}`,
    `## Session seed\n${turn.seed.trim()}`,
    `## Additional instructions for this turn\n${turn.additionalInstructions?.trim() || "Be creative."}`,
  ].join("\n\n") + background;
}

function conversation(turn: RoleplayTurn, background: string): OpenAI.Chat.ChatCompletionMessageParam[] {
  const past = turn.history
    .filter((item) => item.content.trim() !== "")
    .map((item): OpenAI.Chat.ChatCompletionMessageParam =>
      item.role.toLowerCase() === "assistant"
        ? { role: "assistant", content: item.content }
        : { role: "user", content: item.content },
    );
  return [
    { role: "system", content: systemMessage(turn, background) },
    ...past,
    { role: "user", content: turn.message },
  ];
}

/** Returns the character's in-character reply. Throws when the model returns nothing. */
export async function roleplayReply(turn: RoleplayTurn): Promise<string> {
  const { client, modelName } = await getLlmForCurrentUser();
  const background = masterSubjectPromptBlock(await currentMasterSubject());
  const response = await client.chat.completions.create({
    model: modelName,
    messages: conversation(turn, background),
    temperature: 0.9,
  });
  const text = response.choices[0]?.message?.content?.trim() ?? "";
  if (!text) throw new Error("The roleplay did not return a reply. Try again.");
  return text;
}
