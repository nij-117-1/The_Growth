// src/features/tools/chatbot/types.ts
/** Data shapes for the chatbot. Stored per user on the server (see lib/store.ts). */

export interface Persona {
  id: string;
  name: string;
  description: string;
  avatar: string;
  systemPrompt: string;
  /** Optional model override. Empty uses the chat model from Settings > AI. */
  model: string;
  temperature: number;
  topP: number;
  maxTokens: number;
  starters: string[];
  createdAt: string;
  updatedAt: string;
}

export type PersonaDraft = Omit<Persona, "id" | "createdAt" | "updatedAt">;

export interface ChatbotSettings {
  defaultPersonaId: string;
  historyLimit: number;
  autoSpeak: boolean;
}

export type MessageRole = "user" | "assistant";
export type MessageStatus = "done" | "error";

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  status: MessageStatus;
  error: string | null;
  createdAt: string;
}

export interface ChatThread {
  id: string;
  personaId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatbotState {
  personas: Persona[];
  settings: ChatbotSettings;
  threads: ChatThread[];
}

export interface TurnResult {
  thread: ChatThread;
  messages: ChatMessage[];
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
