// src/features/agent-builder/lib/agent-memory.ts
/**
 * Reads and writes the working memory of one user with one agent. The agent
 * keeps it up to date during chats, and the user can view and edit it on the
 * chat page. It is stored per user and per agent (see memoryResourceId).
 */

import { memoryResourceId, type AgentConfig } from "./agent-store";
import { getThreadMemory, workingMemoryOptions } from "./mastra-runtime";

export interface AgentMemory {
  enabled: boolean;
  content: string;
}

export async function readAgentMemory(config: AgentConfig, username: string): Promise<AgentMemory> {
  if (!config.memoryEnabled) return { enabled: false, content: "" };
  const content = await getThreadMemory().getWorkingMemory({
    threadId: "",
    resourceId: memoryResourceId(config.id, username),
    memoryConfig: { workingMemory: workingMemoryOptions() },
  });
  return { enabled: true, content: content ?? "" };
}

export async function writeAgentMemory(config: AgentConfig, username: string, content: string): Promise<void> {
  if (!config.memoryEnabled) throw new Error("Memory is turned off for this agent.");
  await getThreadMemory().updateWorkingMemory({
    threadId: "",
    resourceId: memoryResourceId(config.id, username),
    workingMemory: content,
    memoryConfig: { workingMemory: workingMemoryOptions() },
  });
}
