// src/features/tools/chatbot/lib/store.ts
/** Per-user storage for personas, settings, chats, and messages. Server-only. */
import "server-only";
import { readUserData, updateUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import type { ChatbotSettings, ChatMessage, ChatThread, Persona } from "../types";
import { normalizePersonas } from "./persona-model";
import { DEFAULT_CHATBOT_SETTINGS, normalizeChatbotSettings } from "./settings-model";
import { normalizeMessages, normalizeThreads } from "./thread-model";

/** One file holds personas, settings, and the chat list. Each chat's messages get their own file. */
const STATE_NAMESPACE = "chatbot";

interface StoredState {
  personas: unknown;
  settings: unknown;
  threads: unknown;
}

function messagesNamespace(threadId: string): string {
  return `chatbot-${threadId}`;
}

export async function loadState(username: string): Promise<{ personas: Persona[]; settings: ChatbotSettings; threads: ChatThread[] }> {
  const raw = await readUserData<Partial<StoredState>>(username, STATE_NAMESPACE, {});
  return {
    personas: normalizePersonas(raw.personas),
    settings: normalizeChatbotSettings(raw.settings ?? DEFAULT_CHATBOT_SETTINGS),
    threads: normalizeThreads(raw.threads),
  };
}

export async function updateState(
  username: string,
  updater: (current: { personas: Persona[]; settings: ChatbotSettings; threads: ChatThread[] }) => {
    personas: Persona[];
    settings: ChatbotSettings;
    threads: ChatThread[];
  },
): Promise<void> {
  await updateUserData<Partial<StoredState>>(username, STATE_NAMESPACE, {}, async (raw) => {
    const next = updater({
      personas: normalizePersonas(raw.personas),
      settings: normalizeChatbotSettings(raw.settings ?? DEFAULT_CHATBOT_SETTINGS),
      threads: normalizeThreads(raw.threads),
    });
    return { personas: next.personas, settings: next.settings, threads: next.threads };
  });
}

export async function loadMessages(username: string, threadId: string): Promise<ChatMessage[]> {
  return normalizeMessages(await readUserData<unknown>(username, messagesNamespace(threadId), []));
}

export async function saveMessages(username: string, threadId: string, messages: ChatMessage[]): Promise<void> {
  await writeUserData(username, messagesNamespace(threadId), messages);
}

/** There is no delete helper in the user-data store, so a removed chat's messages are emptied. */
export async function clearMessages(username: string, threadId: string): Promise<void> {
  await saveMessages(username, threadId, []);
}
