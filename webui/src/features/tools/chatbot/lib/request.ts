// src/features/tools/chatbot/lib/request.ts
/**
 * Builds the chat messages sent to the OpenAI SDK. Pure functions, no network access, so this file
 * can be imported by client and server code alike. The model call itself lives in actions.ts.
 */
import type OpenAI from "openai";
import type { ChatMessage, Persona } from "../types";

/** Longest message the server accepts. The composer shows a counter near it. */
export const MESSAGE_CHARS = 8000;

export interface RequestMessage {
  role: "user" | "assistant";
  content: string;
}

/** Keeps the last `historyLimit` finished turns, plus the system prompt when it is set. */
export function buildRequestMessages(history: ChatMessage[], historyLimit: number): RequestMessage[] {
  return history
    .filter((message) => message.status === "done" && message.content.trim() !== "")
    .slice(-historyLimit)
    .map((message) => ({ role: message.role, content: message.content }));
}

/** System prompt first (when set), then the conversation turns in order. */
export function toChatMessages(systemPrompt: string, turns: RequestMessage[]): OpenAI.Chat.ChatCompletionMessageParam[] {
  const system = systemPrompt.trim();
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = system ? [{ role: "system", content: system }] : [];
  for (const turn of turns) {
    messages.push(turn.role === "user" ? { role: "user", content: turn.content } : { role: "assistant", content: turn.content });
  }
  return messages;
}

/** A persona's model override wins; otherwise the chat model from Settings > AI is used. */
export function resolveModel(persona: Persona): string {
  return persona.model.trim();
}

/** Sampling settings for one persona, named as the OpenAI API expects them. */
export function modelConfigFor(persona: Persona): { temperature: number; top_p: number; max_tokens?: number; model?: string } {
  const config: { temperature: number; top_p: number; max_tokens?: number; model?: string } = {
    temperature: persona.temperature,
    top_p: persona.topP,
  };
  if (persona.maxTokens > 0) config.max_tokens = persona.maxTokens;
  const model = resolveModel(persona);
  if (model) config.model = model;
  return config;
}
