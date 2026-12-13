// src/features/agent-builder/lib/a2a-agent-store.ts
/**
 * JSON file store for remote agents that speak the A2A protocol. An entry holds
 * the agent card as it was last fetched, plus the JSON-RPC endpoint the chat
 * sends messages to. Path is set by A2A_AGENTS_JSON_PATH (default ./data/a2a-agents.json).
 */

import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export interface A2ASkill {
  id: string;
  name: string;
  description: string;
}

export interface A2AAgentConfig {
  id: string;
  /** The address the user entered. The agent card is fetched from it. */
  sourceUrl: string;
  /** JSON-RPC endpoint from the agent card's supported interfaces. */
  endpointUrl: string;
  name: string;
  description: string;
  version: string;
  skills: A2ASkill[];
  createdAt: string;
  updatedAt: string;
}

function storePath() {
  return path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    process.env.A2A_AGENTS_JSON_PATH || "./data/a2a-agents.json",
  );
}

async function readAll(): Promise<A2AAgentConfig[]> {
  try {
    const raw = await readFile(storePath(), "utf8");
    return JSON.parse(raw) as A2AAgentConfig[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function writeAll(agents: A2AAgentConfig[]) {
  await mkdir(path.dirname(storePath()), { recursive: true });
  await writeFile(storePath(), JSON.stringify(agents, null, 2));
}

export async function listA2AAgents(): Promise<A2AAgentConfig[]> {
  const agents = await readAll();
  return agents.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getA2AAgent(id: string): Promise<A2AAgentConfig | undefined> {
  const agents = await readAll();
  return agents.find((agent) => agent.id === id);
}

export async function createA2AAgent(input: Omit<A2AAgentConfig, "id" | "createdAt" | "updatedAt">): Promise<A2AAgentConfig> {
  const agents = await readAll();
  if (agents.some((agent) => agent.endpointUrl === input.endpointUrl)) {
    throw new Error("This A2A agent is already added.");
  }
  const now = new Date().toISOString();
  const agent: A2AAgentConfig = { id: randomUUID(), ...input, createdAt: now, updatedAt: now };
  await writeAll([...agents, agent]);
  return agent;
}

export async function updateA2AAgent(
  id: string,
  input: Omit<A2AAgentConfig, "id" | "createdAt" | "updatedAt">,
): Promise<A2AAgentConfig | undefined> {
  const agents = await readAll();
  const index = agents.findIndex((agent) => agent.id === id);
  if (index === -1) return undefined;
  const updated: A2AAgentConfig = {
    ...agents[index],
    ...input,
    updatedAt: new Date().toISOString(),
  };
  agents[index] = updated;
  await writeAll(agents);
  return updated;
}

export async function deleteA2AAgent(id: string): Promise<boolean> {
  const agents = await readAll();
  if (!agents.some((agent) => agent.id === id)) return false;
  await writeAll(agents.filter((agent) => agent.id !== id));
  return true;
}
