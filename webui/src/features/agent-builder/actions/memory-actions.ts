// src/features/agent-builder/actions/memory-actions.ts
"use server";

/**
 * Server actions for the agent memory editor on the chat page. Each user sees
 * and edits only their own memory for the agent.
 */
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { resolveAgent } from "../lib/resolve-agent";
import { readAgentMemory, writeAgentMemory, type AgentMemory } from "../lib/agent-memory";

const MAX_MEMORY_CHARS = 20000;

export async function loadAgentMemory(agentId: string): Promise<AgentMemory> {
  const identity = await validateIdentity();
  const config = await resolveAgent(agentId, identity.username);
  if (!config) throw new Error("This agent no longer exists.");
  return readAgentMemory(config, identity.username);
}

export async function saveAgentMemory(agentId: string, content: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const identity = await validateIdentity();
  const config = await resolveAgent(agentId, identity.username);
  if (!config) return { ok: false, error: "This agent no longer exists." };
  if (content.length > MAX_MEMORY_CHARS) return { ok: false, error: `Memory must be ${MAX_MEMORY_CHARS} characters or fewer.` };

  try {
    await writeAgentMemory(config, identity.username, content);
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save memory." };
  }
  return { ok: true };
}
