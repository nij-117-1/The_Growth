// src/features/tools/agent/lib/agent-model.ts
/** Agent defaults, validation, and tool naming. Pure functions, no storage or network access. */
import type { Agent, AgentDraft, McpServer, ToolMode, ToolSpec } from "../types";

export const DEFAULT_SYSTEM_PROMPT = [
  "You are a helpful assistant.",
  "Use the available tools when they help answer the request.",
  "Some tool calls need the user's approval; if the user denies one, do not retry it. Explain what you could not do.",
  "Keep answers short and clear.",
].join(" ");

export const TOOL_MODES: ToolMode[] = ["auto", "ask", "ask-edit", "deny"];
export const MAX_STEPS_LIMIT = 20;
export const NAME_LIMIT = 60;

export const TOOL_MODE_HELP: Record<ToolMode, string> = {
  auto: "Runs without asking",
  ask: "Asks you first",
  "ask-edit": "Asks, and lets you edit the arguments",
  deny: "Never runs",
};

const MODES = new Set<string>(TOOL_MODES);

export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function blankDraft(): AgentDraft {
  return {
    id: null,
    name: "",
    description: "",
    systemPrompt: DEFAULT_SYSTEM_PROMPT,
    model: "",
    temperature: 0.2,
    maxSteps: 8,
    servers: [],
    policy: {},
    defaultMode: "ask",
  };
}

export function draftFromAgent(agent: Agent): AgentDraft {
  return {
    id: agent.id,
    name: agent.name,
    description: agent.description,
    systemPrompt: agent.systemPrompt,
    model: agent.llm.model,
    temperature: agent.llm.temperature,
    maxSteps: agent.llm.maxSteps,
    servers: agent.servers.map((server) => ({ id: server.id, name: server.name, url: server.url, token: "" })),
    policy: { ...agent.policy },
    defaultMode: agent.defaultMode,
  };
}

/** Reads a saved agent from storage. Returns null when the record is unusable. */
export function normalizeAgent(raw: unknown): Agent | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<Agent> & { llm?: Partial<Agent["llm"]> };
  if (typeof value.id !== "string" || !value.id) return null;

  const policy: Record<string, ToolMode> = {};
  for (const [tool, mode] of Object.entries(value.policy ?? {})) {
    if (typeof mode === "string" && MODES.has(mode)) policy[tool] = mode as ToolMode;
  }
  const servers: McpServer[] = Array.isArray(value.servers)
    ? value.servers.flatMap((server: Partial<McpServer>) =>
        typeof server?.id === "string"
          ? [{ id: server.id, name: String(server.name ?? ""), url: String(server.url ?? ""), hasToken: server.hasToken === true }]
          : [],
      )
    : [];

  return {
    id: value.id,
    name: typeof value.name === "string" ? value.name : "",
    description: typeof value.description === "string" ? value.description : "",
    systemPrompt: typeof value.systemPrompt === "string" ? value.systemPrompt : DEFAULT_SYSTEM_PROMPT,
    llm: {
      model: typeof value.llm?.model === "string" ? value.llm.model : "",
      temperature: typeof value.llm?.temperature === "number" ? value.llm.temperature : 0.2,
      maxSteps: typeof value.llm?.maxSteps === "number" ? value.llm.maxSteps : 8,
    },
    servers,
    policy,
    defaultMode: typeof value.defaultMode === "string" && MODES.has(value.defaultMode) ? value.defaultMode : "ask",
    createdAt: typeof value.createdAt === "number" ? value.createdAt : 0,
    updatedAt: typeof value.updatedAt === "number" ? value.updatedAt : 0,
  };
}

/** Returns the problems with a draft. An empty list means it can be saved. */
export function validateDraft(draft: AgentDraft): string[] {
  const errors: string[] = [];
  if (!draft.name.trim()) errors.push("Give the agent a name.");
  if (draft.name.trim().length > NAME_LIMIT) errors.push(`The name must be ${NAME_LIMIT} characters or fewer.`);
  if (!draft.systemPrompt.trim()) errors.push("The system prompt cannot be empty.");
  if (!Number.isFinite(draft.temperature) || draft.temperature < 0 || draft.temperature > 2) {
    errors.push("Temperature must be between 0 and 2.");
  }
  if (!Number.isInteger(draft.maxSteps) || draft.maxSteps < 1 || draft.maxSteps > MAX_STEPS_LIMIT) {
    errors.push(`Max steps must be a whole number from 1 to ${MAX_STEPS_LIMIT}.`);
  }

  const names = new Set<string>();
  draft.servers.forEach((server, index) => {
    const label = server.name.trim() || `Server ${index + 1}`;
    if (!server.name.trim()) errors.push(`Server ${index + 1} needs a name.`);
    const key = sanitizeName(server.name).toLowerCase();
    if (server.name.trim() && names.has(key)) errors.push(`Server names must be unique: "${label}" is used twice.`);
    names.add(key);
    if (!isHttpUrl(server.url)) errors.push(`${label}: the URL must start with http:// or https://.`);
  });
  return errors;
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Keeps only the characters function names allow. */
export function sanitizeName(value: string): string {
  return value.trim().replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "tool";
}

/** The policy key for a tool as the model sees it. Matches buildToolRegistry's naming. */
export function policyKey(serverName: string, toolName: string): string {
  return `${sanitizeName(serverName)}__${sanitizeName(toolName)}`;
}

export interface RegistrySource {
  server: { id: string; name: string };
  tools: ToolSpec[];
}

export interface ToolRoute {
  serverId: string;
  toolName: string;
}

export interface ToolRegistry {
  tools: ToolSpec[];
  routes: Record<string, ToolRoute>;
}

/** Gives every tool a model-facing name "<server>__<tool>", unique across servers. */
export function buildToolRegistry(sources: RegistrySource[]): ToolRegistry {
  const tools: ToolSpec[] = [];
  const routes: Record<string, ToolRoute> = {};
  for (const { server, tools: serverTools } of sources) {
    for (const tool of serverTools) {
      const base = policyKey(server.name, tool.name);
      let name = base;
      for (let n = 2; routes[name]; n += 1) name = `${base}_${n}`;
      routes[name] = { serverId: server.id, toolName: tool.name };
      tools.push({
        name,
        description: [server.name ? `[${server.name}]` : "", tool.description ?? ""].filter(Boolean).join(" "),
        inputSchema: tool.inputSchema,
      });
    }
  }
  return { tools, routes };
}
