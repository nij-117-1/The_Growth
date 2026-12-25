// src/features/agent-builder/lib/thread-import.ts
/** Writes a conversation saved by an older chat into the agent chat's store. Server only. */
import "server-only";
import { memoryResourceId } from "./agent-store";
import { getThreadMemory } from "./mastra-runtime";

export interface ImportedThread {
  /** Fixed per source conversation, so importing twice can't make two. */
  threadId: string;
  agentId: string;
  username: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, unknown>;
  messages: { role: "user" | "assistant"; text: string; createdAt: Date }[];
}

export async function importThread(source: ImportedThread): Promise<void> {
  const memory = getThreadMemory();
  const { threadId, agentId } = source;
  const resourceId = memoryResourceId(agentId, source.username);
  if (await memory.getThreadById({ threadId })) return;

  await memory.saveThread({
    thread: {
      id: threadId,
      resourceId,
      title: source.title.slice(0, 80),
      createdAt: source.createdAt,
      updatedAt: source.updatedAt,
      metadata: { agentId, rootThreadId: threadId, ...source.metadata },
    },
  });
  const messages = source.messages.map((message, index) => ({
    id: `${threadId}-${index}`,
    role: message.role,
    threadId,
    resourceId,
    createdAt: message.createdAt,
    content: { format: 2 as const, parts: [{ type: "text" as const, text: message.text }] },
  }));
  try {
    if (messages.length) await memory.saveMessages({ messages });
  } catch (error) {
    // A thread that exists is taken as fully imported, so a half one must not stay.
    await memory.deleteThread(threadId);
    throw error;
  }
}
