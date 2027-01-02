// src/features/agent-builder/lib/agent-store.ts
/**
 * JSON file store for agent definitions created on the setup page.
 * Path is set by DATA_DIR/agents.json (or AGENTS_JSON_PATH).
 * API keys and MCP bearer tokens live only in this file on the server;
 * clients get PublicAgent, which omits them.
 */

import { dataLocationFromEnv } from "@/lib/data-dir";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { decryptSecret, encryptSecret } from "@/features/ai/lib/crypto";
import type { CardDefinition } from "./custom-cards";
import { cleanStartForm, type FormField } from "./start-form";
import { withFileLock } from "@/features/user-data/lib/json-file";

/**
 * Who must approve a tool call before it runs. "user" pauses the chat for the
 * user; "admin" pauses until an admin approves on the Admin Approvals page;
 * "both" asks the user first, then an admin.
 */
export const APPROVAL_LEVELS = ["user", "admin", "both"] as const;
export type ApprovalLevel = (typeof APPROVAL_LEVELS)[number];

export function isApprovalLevel(value: unknown): value is ApprovalLevel {
  return APPROVAL_LEVELS.includes(value as ApprovalLevel);
}
import type { FollowUp } from "../prebuilt/types";
import type { CardToolName } from "./cards";

export interface McpServerConfig {
  name: string;
  url: string;
  token: string;
  /** Namespaced tool keys (serverName_toolName) that this agent may use. */
  tools: string[];
  /** Approval level per enabled tool key. Tools without an entry run freely. */
  approvals: Record<string, ApprovalLevel>;
}

/** A skill the agent can load on demand: instructions the model reads when the description fits. */
export interface SkillConfig {
  name: string;
  description: string;
  instructions: string;
}

export interface AgentConfig {
  id: string;
  /** Set only for a prebuilt agent: the user it is running for. Never stored. */
  owner?: string;
  /** A user's own agent (with `owner`). Prebuilt ones have only `owner`. */
  personal?: { temperature: number; topP: number; maxTokens: number };
  /** Kept out of the traces administrators can read. */
  untraced?: boolean;
  name: string;
  description: string;
  instructions: string;
  baseUrl: string;
  model: string;
  apiKey: string;
  mcpServers: McpServerConfig[];
  /** Other saved agents this agent can hand work to, as sub-agents. */
  subAgentIds: string[];
  /** Allows memory files per user (lib/memory-store.ts). Off by default. */
  memoryEnabled: boolean;
  /** Allows reading and updating the user's shared profile and dashboard. Off by default. */
  profileEnabled?: boolean;
  dashboardEnabled?: boolean;
  skills: SkillConfig[];
  /** New chats start with the canvas on. Each chat can switch it. */
  canvasEnabled?: boolean;
  /** New chats start with diagrams on. */
  diagramEnabled?: boolean;
  /** Custom cards the agent can show beside the chat. Kept while switched off. */
  cardsEnabled?: boolean;
  cards?: CardDefinition[];
  /** Built-in cards switched on, each its own tool. */
  builtInCards?: CardToolName[];
  /** One-tap requests under the latest reply. */
  followUps?: FollowUp[];
  /** Lists the key concepts under each reply, with one more model call per reply. */
  keyConcepts?: boolean;
  /** Can be picked for a chat room. */
  chatRoomEligible?: boolean;
  /** Talk-only agent: it runs with no tools, memory, skills, or sub-agents, in every chat. */
  persona?: boolean;
  /** Example prompts shown on an empty chat. Up to four, written by the agent's owner. */
  starters: string[];
  /** Asked before a new chat starts. */
  startForm?: FormField[];
  /** The model profile the agent was saved from. Its fields were copied, so this is only a reference. */
  profileId?: string;
  /** The profile's updatedAt when the agent was saved. A later profile edit makes the copy stale. */
  profileUpdatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type PublicMcpServer = Omit<McpServerConfig, "token"> & { hasToken: boolean };

export type PublicAgent = Omit<AgentConfig, "apiKey" | "mcpServers"> & {
  hasApiKey: boolean;
  mcpServers: PublicMcpServer[];
};

export type AgentInput = Pick<
  AgentConfig,
  "name" | "description" | "instructions" | "baseUrl" | "model" | "apiKey" | "mcpServers" | "subAgentIds" | "memoryEnabled" | "profileEnabled" | "dashboardEnabled" | "canvasEnabled" | "diagramEnabled" | "cardsEnabled" | "cards" | "builtInCards" | "followUps" | "keyConcepts" | "chatRoomEligible" | "persona" | "skills" | "starters" | "startForm" | "profileId" | "profileUpdatedAt"
>;

export function toPublicAgent(agent: AgentConfig): PublicAgent {
  const { apiKey, mcpServers, ...rest } = agent;
  return {
    ...rest,
    hasApiKey: apiKey.length > 0,
    mcpServers: mcpServers.map(({ token, ...server }) => ({ ...server, hasToken: token.length > 0 })),
  };
}

function storePath() {
  return dataLocationFromEnv("AGENTS_JSON_PATH", "agents.json");
}

/** Secrets in agents.json are stored as "enc:v1:<ciphertext>". Older plain values still load. */
const SECRET_PREFIX = "enc:v1:";

function sealSecret(value: string): string {
  return value ? `${SECRET_PREFIX}${encryptSecret(value)}` : "";
}

function openSecret(value: string): string {
  return value.startsWith(SECRET_PREFIX) ? decryptSecret(value.slice(SECRET_PREFIX.length)) : value;
}

function sealAgent(agent: AgentConfig): AgentConfig {
  return {
    ...agent,
    apiKey: sealSecret(agent.apiKey),
    mcpServers: agent.mcpServers.map((server) => ({ ...server, token: sealSecret(server.token) })),
  };
}

function openAgent(agent: AgentConfig): AgentConfig {
  return {
    ...agent,
    apiKey: openSecret(agent.apiKey ?? ""),
    mcpServers: (agent.mcpServers ?? []).map((server) => ({ ...server, token: openSecret(server.token ?? "") })),
  };
}

async function readAll(): Promise<AgentConfig[]> {
  try {
    const raw = await readFile(storePath(), "utf8");
    const agents = (JSON.parse(raw) as AgentConfig[]).map(openAgent);
    return agents.map((agent) => ({
      ...agent,
      mcpServers: (agent.mcpServers ?? []).map((server) => ({ ...server, approvals: server.approvals ?? {} })),
      subAgentIds: agent.subAgentIds ?? [],
      memoryEnabled: agent.memoryEnabled ?? false,
      profileEnabled: agent.profileEnabled ?? false,
      dashboardEnabled: agent.dashboardEnabled ?? false,
      skills: agent.skills ?? [],
      canvasEnabled: agent.canvasEnabled ?? false,
      diagramEnabled: agent.diagramEnabled ?? false,
      cardsEnabled: agent.cardsEnabled ?? false,
      cards: agent.cards ?? [],
      chatRoomEligible: agent.chatRoomEligible ?? false,
      persona: agent.persona ?? false,
      starters: agent.starters ?? [],
      startForm: cleanStartForm(agent.startForm),
    }));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function writeAll(agents: AgentConfig[]) {
  await mkdir(path.dirname(storePath()), { recursive: true });
  await writeFile(storePath(), JSON.stringify(agents.map(sealAgent), null, 2));
}

export async function listAgents(): Promise<AgentConfig[]> {
  const agents = await readAll();
  return agents.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getAgent(id: string): Promise<AgentConfig | undefined> {
  const agents = await readAll();
  return agents.find((agent) => agent.id === id);
}

export async function createAgent(input: AgentInput): Promise<AgentConfig> {
  // The whole read-modify-write runs under the file lock, so two saves cannot drop each other.
  return withFileLock(storePath(), async () => {
    const agents = await readAll();
    const now = new Date().toISOString();
    const agent: AgentConfig = { id: randomUUID(), ...input, createdAt: now, updatedAt: now };
    await writeAll([...agents, agent]);
    return agent;
  });
}

/**
 * Empty secrets keep the stored value, so edit forms never need to re-send them:
 * an empty apiKey keeps the saved key, and an MCP server with an empty token keeps
 * the saved token when its name and URL are unchanged.
 */
export async function updateAgent(id: string, input: AgentInput): Promise<AgentConfig | undefined> {
  return withFileLock(storePath(), () => updateAgentLocked(id, input));
}

async function updateAgentLocked(id: string, input: AgentInput): Promise<AgentConfig | undefined> {
  const agents = await readAll();
  const index = agents.findIndex((agent) => agent.id === id);
  if (index === -1) return undefined;
  const current = agents[index];

  const mcpServers = input.mcpServers.map((server) => {
    if (server.token) return server;
    const saved = current.mcpServers.find((s) => s.name === server.name && s.url === server.url);
    return { ...server, token: saved?.token ?? "" };
  });

  const updated: AgentConfig = {
    ...current,
    ...input,
    apiKey: input.apiKey || current.apiKey,
    mcpServers,
    updatedAt: new Date().toISOString(),
  };
  agents[index] = updated;
  await writeAll(agents);
  return updated;
}

/**
 * Memory key for one user and one agent. Threads and working memory are stored
 * under it, so each agent keeps its own memory for each user.
 */
export function memoryResourceId(agentId: string, username: string): string {
  return `${agentId}:${username}`;
}

/** True when delegating from ownerId to any of subAgentIds would lead back to ownerId. */
export function subAgentsWouldLoop(agents: AgentConfig[], ownerId: string, subAgentIds: string[]): boolean {
  const byId = new Map(agents.map((agent) => [agent.id, agent]));
  const seen = new Set<string>();
  const pending = [...subAgentIds];
  while (pending.length) {
    const id = pending.pop() as string;
    if (id === ownerId) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    pending.push(...(byId.get(id)?.subAgentIds ?? []));
  }
  return false;
}

export async function deleteAgent(id: string): Promise<boolean> {
  return withFileLock(storePath(), async () => {
    const agents = await readAll();
    if (!agents.some((agent) => agent.id === id)) return false;
    const remaining = agents
      .filter((agent) => agent.id !== id)
      .map((agent) => ({ ...agent, subAgentIds: agent.subAgentIds.filter((subId) => subId !== id) }));
    await writeAll(remaining);
    return true;
  });
}
