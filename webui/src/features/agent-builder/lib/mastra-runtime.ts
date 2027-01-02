// src/features/agent-builder/lib/mastra-runtime.ts
/**
 * Builds Mastra agents from saved configs. Each agent gets its own Mastra
 * instance (cached until the agent or any of its sub-agents changes) that
 * shares one LibSQL store, so chat history persists across restarts.
 *
 * Every agent calls an OpenAI-compatible endpoint: its own baseUrl, model
 * name, and API key from the setup form. Its selected MCP tools are loaded
 * from its MCP servers when the runtime is built.
 *
 * Sub-agents: a saved agent can list other saved agents. Those are passed to
 * Mastra as sub-agents, so the parent gets an `agent-<name>` tool for each one
 * and can delegate to it. Each sub-agent runs with its own model, tools, and
 * approvals.
 */

import { getMasterSubjectScope, masterSubjectPromptBlock } from "@/features/master-subject/lib/context";
import { dataLocationFromEnv } from "@/lib/data-dir";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { Agent } from "@mastra/core/agent";
import { Mastra } from "@mastra/core";
import { createTool, type Tool } from "@mastra/core/tools";
import { LibSQLStore } from "@mastra/libsql";
import { createSkill } from "@mastra/core/skills";
import { Memory } from "@mastra/memory";
import type { MCPClient } from "@mastra/mcp";
import { withStandingRules } from "../prebuilt/standing";
import { listAgents, memoryResourceId, type AgentConfig } from "./agent-store";
import {
  ADMIN_APPROVAL_KIND,
  adminApprovalDecision,
  adminApprovalPayload,
  levelForTool,
  needsAdminApproval,
  needsUserApproval,
} from "./approval-policy";
import { findAgentDefinition } from "./definitions";
import { HISTORY_WINDOW } from "./compression";
import { canvasTrimProcessor, chatSettingsProcessor, compressionProcessor } from "./compression-processor";
import { loadSelectedTools } from "./mcp-tools";
import { importOldMemory, readChoices } from "./memory-store";
import { memoryProcessor, memoryTools } from "./memory-tools";
import { coachSubjectId } from "./coach-id";
import { memoryId } from "./skill-scope";
import { chatFields } from "./start-form";
import { abilitiesFor, type Abilities, type AbilityChoices } from "./memory-text";
import { getObservability } from "./tracing";

interface Runtime {
  fingerprint: string;
  mastra: Mastra;
  mcpClients: MCPClient[];
}

interface BuildState {
  agents: Map<string, AgentConfig>;
  built: Map<string, Agent>;
  clients: MCPClient[];
  /** The user the runtime is for. Unset for a shared runtime, which has no memory tools. */
  username?: string;
  choices: Record<string, AbilityChoices>;
  /** The skill whose memory the run uses. */
  subjectId: string | null;
}

const runtimes = new Map<string, Runtime>();
let storage: LibSQLStore | undefined;

function getStorage(): LibSQLStore {
  if (!storage) {
    const dbPath = dataLocationFromEnv("AGENT_MEMORY_DB_PATH", "mastra.db");
    mkdirSync(path.dirname(dbPath), { recursive: true });
    storage = new LibSQLStore({ id: "agent-builder-storage", url: `file:${dbPath}` });
  }
  return storage;
}

/** Reads thread history from the shared store without loading the agent's tools. */
export function getThreadMemory() {
  return new Memory({ storage: getStorage(), options: { lastMessages: HISTORY_WINDOW } });
}

/** The old per-user working memory, read once to seed MEMORY.md. */
async function oldWorkingMemory(agentId: string, username: string): Promise<string | null> {
  return getThreadMemory().getWorkingMemory({
    threadId: "",
    resourceId: memoryResourceId(agentId, username),
    memoryConfig: { workingMemory: { enabled: true, scope: "resource" } },
  });
}

/** Copies the old working memory into MEMORY.md if that has not happened yet. */
export async function prepareMemory(agentId: string, username: string): Promise<void> {
  // A skill's own folder starts empty. The old memory belongs to the agent's original folder.
  if (agentId.includes("@")) return;
  try {
    await importOldMemory(username, agentId, () => oldWorkingMemory(agentId, username));
  } catch (error) {
    console.error("Could not import earlier memory", error);
  }
}

/** Sends a chat's settings to the model, for agents that have any. */
function settingsProcessors(fields: ReturnType<typeof chatFields>) {
  return fields ? [chatSettingsProcessor(getThreadMemory, fields)] : [];
}

/** The memory, profile and dashboard tools and context this agent has for this user. */
async function memoryParts(config: AgentConfig, username: string | undefined, choices: Record<string, AbilityChoices>, subjectId: string | null) {
  const on: Abilities = abilitiesFor(config, choices[config.id]).on;
  if (!username || !(on.memory || on.profile || on.dashboard)) return { tools: {}, processors: [] };
  const folder = memoryId(config.id, subjectId, (await getMasterSubjectScope(username)).legacyId, choices[config.id]?.everywhere);
  if (on.memory) await prepareMemory(folder, username);
  // A coach belongs to one skill, whichever is active.
  const context = { username, agentId: folder, agentName: config.name, on, skillId: coachSubjectId(config.id) ?? subjectId };
  return { tools: memoryTools(context), processors: [memoryProcessor(context)] };
}

/** Tool name suffix for a sub-agent, unique within its parent: `agent-<key>`. */
function subAgentKey(config: AgentConfig): string {
  const slug = config.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 30);
  return `${slug || "agent"}_${config.id.slice(0, 8)}`;
}

/**
 * Wraps a tool with its approval rules. An admin approval suspends the run with
 * a payload for the Admin Approvals page. When an admin resumes it, the call
 * either runs the tool or returns a rejection to the model.
 *
 * A user approval is a per-call gate on the chat route, which Mastra does not
 * pass into sub-agent runs. So a sub-agent's user approval is set on its tool
 * instead (`userInTool`).
 */
function gateTool(key: string, tool: Tool, level: ReturnType<typeof levelForTool>, userInTool: boolean) {
  const user = userInTool && needsUserApproval(level);
  const admin = needsAdminApproval(level);
  if (!user && !admin) return tool;

  return createTool({
    id: key,
    description: tool.description,
    inputSchema: tool.inputSchema,
    ...(user ? { requireApproval: true } : {}),
    ...(admin ? { suspendSchema: adminApprovalPayload, resumeSchema: adminApprovalDecision } : {}),
    execute: async (input, context) => {
      if (!admin) return tool.execute?.(input, context as Parameters<NonNullable<Tool["execute"]>>[1]);

      // During an agent run, suspend and resume live on context.agent.
      const resumeData = context.agent?.resumeData ?? context.resumeData;
      const suspend = context.agent?.suspend ?? context.suspend;
      if (!resumeData) {
        await suspend?.({ kind: ADMIN_APPROVAL_KIND, toolName: key, args: input });
        return undefined;
      }
      if (!resumeData.approved) {
        const reason = resumeData.reason ? `: ${resumeData.reason}` : ".";
        return { error: `The administrator rejected this tool call${reason}` };
      }
      return tool.execute?.(input, context as Parameters<NonNullable<Tool["execute"]>>[1]);
    },
  });
}

/**
 * Builds an agent and, first, every sub-agent it lists. Shared sub-agents are
 * built once. `isSub` is true when the agent is built to run under a supervisor.
 */
async function buildAgent(config: AgentConfig, state: BuildState, isSub: boolean): Promise<Agent> {
  const existing = state.built.get(config.id);
  if (existing) return existing;

  // Throws if a selected MCP server is unreachable, so the chat can report it
  // instead of silently running without tools.
  // A persona is talk-only, so it never loads tools, even if a saved copy still lists some.
  const { tools: loaded, client } = await loadSelectedTools(config.persona ? [] : config.mcpServers);
  if (client) state.clients.push(client);
  const tools = Object.fromEntries(
    Object.entries(loaded).map(([key, tool]) => [key, gateTool(key, tool, levelForTool(config, key), isSub)]),
  );

  const subAgents: Record<string, Agent> = {};
  for (const subId of config.subAgentIds) {
    const sub = state.agents.get(subId);
    if (!sub) throw new Error(`A sub-agent of "${config.name}" no longer exists. Edit the agent and pick its sub-agents again.`);
    subAgents[subAgentKey(sub)] = await buildAgent(sub, state, true);
  }

  const memory = config.persona ? { tools: {}, processors: [] } : await memoryParts(config, state.username, state.choices, state.subjectId);
  const agent = new Agent({
    id: config.id,
    name: config.name,
    description: config.description || undefined,
    instructions: config.instructions,
    model: {
      providerId: "custom",
      modelId: config.model,
      url: config.baseUrl,
      apiKey: config.apiKey,
    },
    skills: config.persona ? [] : config.skills.map((skill) => createSkill(skill)),
    memory: new Memory({ options: { lastMessages: HISTORY_WINDOW } }),
    tools: { ...tools, ...memory.tools },
    agents: config.persona ? {} : subAgents,
    inputProcessors: [compressionProcessor(getThreadMemory), ...settingsProcessors(chatFields(undefined, config.startForm)), ...memory.processors, canvasTrimProcessor],
  });
  state.built.set(config.id, agent);
  return agent;
}

/** The instructions the model gets for a prebuilt agent: its own text, then today's date and the standing rules. */
function prebuiltInstructions(instructions: string): string {
  return withStandingRules(instructions, new Date());
}

const NO_MODEL = "Add a model profile in Settings > AI, or ask an admin to configure a shared key.";

/** A personal agent sends its owner's instructions and settings, plus the memory they switched on. */
async function buildPersonal(
  config: AgentConfig & { personal: NonNullable<AgentConfig["personal"]> },
  choices: Record<string, AbilityChoices>,
  subjectId: string | null,
): Promise<Agent> {
  if (!config.model || !config.apiKey) throw new Error(NO_MODEL);
  const { temperature, topP, maxTokens } = config.personal;
  const memory = await memoryParts(config, config.owner, choices, subjectId);
  return new Agent({
    id: config.id,
    name: config.name,
    description: config.description || undefined,
    instructions: config.instructions,
    model: { providerId: "custom", modelId: config.model, url: config.baseUrl, apiKey: config.apiKey },
    defaultOptions: { modelSettings: { temperature, topP, ...(maxTokens > 0 ? { maxOutputTokens: maxTokens } : {}) } },
    memory: new Memory({ options: { lastMessages: HISTORY_WINDOW } }),
    tools: memory.tools,
    inputProcessors: [compressionProcessor(getThreadMemory), ...settingsProcessors(chatFields(undefined, config.startForm)), ...memory.processors, canvasTrimProcessor],
  });
}

/** A prebuilt agent uses the tools defined in code, bound to the user it runs for. */
async function buildPrebuilt(config: AgentConfig, username: string, choices: Record<string, AbilityChoices>, subjectId: string | null): Promise<Agent> {
  const definition = await findAgentDefinition(config.id, username);
  if (!definition) throw new Error("This agent no longer exists.");
  if (!config.model || !config.apiKey) {
    throw new Error(NO_MODEL);
  }
  const memory = await memoryParts(config, username, choices, subjectId);
  return new Agent({
    id: config.id,
    name: config.name,
    description: config.description,
    instructions: async () => {
      const text = prebuiltInstructions(config.instructions);
      if (!definition.usesMasterSubject) return text;
      const { subject } = await getMasterSubjectScope(username);
      return `${text}${masterSubjectPromptBlock(subject)}`;
    },
    model: { providerId: "custom", modelId: config.model, url: config.baseUrl, apiKey: config.apiKey },
    memory: new Memory({ options: { lastMessages: HISTORY_WINDOW } }),
    tools: { ...definition.tools?.({ username }), ...memory.tools },
    inputProcessors: [
      compressionProcessor(getThreadMemory),
      ...settingsProcessors(chatFields(definition.settings, config.startForm)),
      ...memory.processors,
      canvasTrimProcessor,
    ],
  });
}

/** Changes whenever the agent or anything it delegates to is edited. */
function fingerprint(config: AgentConfig, agents: Map<string, AgentConfig>, seen = new Set<string>()): string {
  if (seen.has(config.id)) return config.id;
  seen.add(config.id);
  const subs = config.subAgentIds.map((subId) => {
    const sub = agents.get(subId);
    return sub ? fingerprint(sub, agents, seen) : `missing:${subId}`;
  });
  return [config.updatedAt, ...subs].join("|");
}

async function disconnectAll(clients: MCPClient[]) {
  await Promise.all(clients.map((client) => client.disconnect().catch(() => undefined)));
}

/** True when this agent or one it delegates to reads or writes a user's files. */
function usesUserFiles(config: AgentConfig, agents: Map<string, AgentConfig>, seen = new Set<string>()): boolean {
  if (seen.has(config.id)) return false;
  seen.add(config.id);
  if (config.memoryEnabled || config.profileEnabled || config.dashboardEnabled) return true;
  return config.subAgentIds.some((id) => {
    const sub = agents.get(id);
    return sub ? usesUserFiles(sub, agents, seen) : false;
  });
}

/**
 * `username` is the person the run is for. Agents that use memory, profile or
 * dashboard get a runtime per user and skill; the others are shared. `subjectId`
 * is that skill, and defaults to the user's active one.
 */
export async function getAgentRuntime(config: AgentConfig, username?: string, subjectId?: string): Promise<Mastra> {
  const agents = new Map((await listAgents()).map((agent) => [agent.id, agent]));
  agents.set(config.id, config);

  const user = config.owner ?? (usesUserFiles(config, agents) ? username : undefined);
  const choices = user ? await readChoices(user) : {};
  const signature = `${fingerprint(config, agents)}|${JSON.stringify(choices)}`;
  const skill = user ? (subjectId ?? (await getMasterSubjectScope(user)).activeId) : null;
  const key = user ? `${config.id}:${user}:${skill ?? ""}` : config.id;
  const cached = runtimes.get(key);
  if (cached && cached.fingerprint === signature) return cached.mastra;

  const state: BuildState = { agents, built: new Map(), clients: [], username: user, choices, subjectId: skill };
  try {
    if (config.personal) state.built.set(config.id, await buildPersonal({ ...config, personal: config.personal }, choices, skill));
    else if (config.owner) state.built.set(config.id, await buildPrebuilt(config, config.owner, choices, skill));
    else await buildAgent(config, state, false);
  } catch (error) {
    await disconnectAll(state.clients);
    throw error;
  }

  const mastra = new Mastra({
    agents: Object.fromEntries(state.built),
    storage: getStorage(),
    ...(config.untraced ? {} : { observability: getObservability() }),
  });

  if (cached) await disconnectAll(cached.mcpClients);
  runtimes.set(key, { fingerprint: signature, mastra, mcpClients: state.clients });
  return mastra;
}

/** The agent instance that owns a config's runs, for streaming, resuming and listing. */
export async function getRuntimeAgent(config: AgentConfig, username?: string, subjectId?: string) {
  const mastra = await getAgentRuntime(config, username, subjectId);
  return mastra.getAgentById(config.id);
}
