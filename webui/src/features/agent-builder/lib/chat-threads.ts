// src/features/agent-builder/lib/chat-threads.ts
/**
 * Conversation threads for the chat page. Each thread is a Mastra thread owned
 * by one user (resourceId) and tagged with the agent it belongs to (metadata).
 * Only the server touches these; the browser sees ChatThread.
 */

import { randomUUID } from "node:crypto";
import { memoryResourceId } from "./agent-store";
import { getThreadMemory } from "./mastra-runtime";

export const DEFAULT_THREAD_TITLE = "New conversation";
const TITLE_MAX_CHARS = 60;

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
}

/** Builds a conversation title from the first user message. */
export function deriveThreadTitle(message: string): string {
  const text = message.trim().replace(/\s+/g, " ");
  const chars = Array.from(text);
  if (chars.length > TITLE_MAX_CHARS) {
    return `${chars.slice(0, TITLE_MAX_CHARS - 1).join("").trimEnd()}…`;
  }
  return text;
}

export async function listOwnedThreads(agentId: string, username: string): Promise<ChatThread[]> {
  const { threads } = await getThreadMemory().listThreads({
    filter: { resourceId: memoryResourceId(agentId, username) },
    perPage: false,
  });
  return threads
    .filter((thread) => thread.metadata?.agentId === agentId)
    .map((thread) => ({
      id: thread.id,
      title: thread.title || DEFAULT_THREAD_TITLE,
      updatedAt: new Date(thread.updatedAt).toISOString(),
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function createOwnedThread(agentId: string, username: string): Promise<ChatThread> {
  const thread = await getThreadMemory().createThread({
    threadId: randomUUID(),
    resourceId: memoryResourceId(agentId, username),
    title: DEFAULT_THREAD_TITLE,
    metadata: { agentId },
  });
  return {
    id: thread.id,
    title: thread.title || DEFAULT_THREAD_TITLE,
    updatedAt: new Date(thread.updatedAt).toISOString(),
  };
}

/** Returns the thread only when it exists, belongs to this user, and is tagged with this agent. */
export async function findOwnedThread(agentId: string, threadId: string, username: string) {
  const thread = await getThreadMemory().getThreadById({ threadId, resourceId: memoryResourceId(agentId, username) });
  if (!thread || thread.metadata?.agentId !== agentId) return null;
  return thread;
}

export async function deleteOwnedThread(agentId: string, threadId: string, resourceId: string) {
  const thread = await findOwnedThread(agentId, threadId, resourceId);
  if (!thread) return false;
  await getThreadMemory().deleteThread(threadId);
  return true;
}
