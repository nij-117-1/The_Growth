"use server";

// src/features/tools/agent/actions.ts
/**
 * Server actions for agents. The model is called here through the OpenAI SDK (never from the browser), MCP
 * servers are reached from the server, and bearer tokens stay encrypted on the server.
 * A turn pauses when a tool needs approval and resumes from the saved history.
 */
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { advance, applyDecision, openCalls, type LoopDeps } from "./lib/agent-loop";
import { buildToolRegistry, isHttpUrl, newId, normalizeAgent, policyKey, validateDraft, TOOL_MODES, type ToolRegistry } from "./lib/agent-model";
import { resolveToolMode } from "./lib/hil-gate";
import { toOpenAIMessages, toOpenAITools, toolCallFrom } from "./lib/openai-messages";
import { openMcpSession, type McpSession } from "./lib/mcp-client";
import {
  appendAudit,
  clearAuditLog,
  loadAgents,
  loadAuditLog,
  loadMessages,
  loadSecrets,
  loadThreads,
  readToken,
  saveAgents,
  saveMessages,
  saveSecrets,
  saveThreads,
  sealToken,
} from "./lib/store";
import { createThread, makeMessage, normalizeMessages, sortThreads } from "./lib/thread-model";
import type {
  ActionResult,
  Agent,
  AgentDraft,
  AgentMessage,
  AgentServerDraft,
  AgentState,
  AgentThread,
  AgentTurnResult,
  AuditEntry,
  CompletionResult,
  PendingApproval,
  ToolCall,
  ToolListing,
  ToolMode,
} from "./types";

const MESSAGE_CHARS = 8000;
const ID_CHARS = 40;

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

function errorText(cause: unknown, fallback: string): string {
  if (cause instanceof AiNotConfiguredError) return cause.message;
  return cause instanceof Error ? cause.message : fallback;
}

async function currentUsername(): Promise<string> {
  return (await getCurrentIdentity()).username;
}

async function loadState(username: string): Promise<AgentState> {
  const [agents, threads, secrets] = await Promise.all([loadAgents(username), loadThreads(username), loadSecrets(username)]);
  return {
    agents: agents.map((agent) => ({
      ...agent,
      servers: agent.servers.map((server) => ({ ...server, hasToken: Boolean(secrets[agent.id]?.[server.id]) })),
    })),
    threads: sortThreads(threads),
  };
}

/** Opens every MCP server of an agent, lists its tools, and builds the model-facing registry. */
async function openRuntime(username: string, agent: Agent): Promise<{ registry: ToolRegistry; sessions: Map<string, McpSession> }> {
  const sessions = new Map<string, McpSession>();
  const sources: Array<{ server: { id: string; name: string }; tools: Awaited<ReturnType<McpSession["listTools"]>> }> = [];
  try {
    for (const server of agent.servers) {
      const token = await readToken(username, agent.id, server.id);
      const session = await openMcpSession(server.url, token, server.name);
      sessions.set(server.id, session);
      sources.push({ server, tools: await session.listTools() });
    }
  } catch (cause) {
    await closeAll(sessions);
    throw cause;
  }
  return { registry: buildToolRegistry(sources), sessions };
}

async function closeAll(sessions: Map<string, McpSession>): Promise<void> {
  await Promise.all([...sessions.values()].map((session) => session.close().catch(() => undefined)));
}

async function completeStep(agent: Agent, messages: AgentMessage[], tools: LoopDeps["tools"]): Promise<CompletionResult> {
  const { client, modelName } = await getLlmForCurrentUser();
  // The agent chooses its own tools ("auto"). tool_choice is only sent when tools are present.
  const response = await client.chat.completions.create({
    model: agent.llm.model || modelName,
    messages: toOpenAIMessages(messages, agent.systemPrompt),
    ...(tools.length > 0 ? { tools: toOpenAITools(tools), tool_choice: "auto" as const } : {}),
    temperature: agent.llm.temperature,
  });
  const message = response.choices[0]?.message;
  const toolCalls: ToolCall[] = [];
  for (const call of message?.tool_calls ?? []) {
    if (call.type === "function") {
      toolCalls.push(toolCallFrom({ id: call.id, name: call.function.name, args: call.function.arguments }));
    }
  }
  return { content: message?.content ?? "", toolCalls };
}

/** Runs fn with loop dependencies wired to this user's MCP sessions. Sessions are always closed. */
async function withRuntime<T>(username: string, agent: Agent, fn: (deps: LoopDeps) => Promise<T>): Promise<T> {
  const { registry, sessions } = await openRuntime(username, agent);
  try {
    const deps: LoopDeps = {
      complete: (messages, tools) => completeStep(agent, messages, tools),
      tools: registry.tools,
      callTool: async (name, args) => {
        const route = registry.routes[name];
        const session = route ? sessions.get(route.serverId) : undefined;
        if (!route || !session) throw new Error(`Tool "${name}" is not available.`);
        return session.callTool(route.toolName, args);
      },
      policy: agent.policy,
      defaultMode: agent.defaultMode,
      audit: (entry: AuditEntry) => appendAudit(username, { ...entry, agentId: agent.id }),
      newId,
      maxSteps: agent.llm.maxSteps,
    };
    return await fn(deps);
  } finally {
    await closeAll(sessions);
  }
}

/** The first open call that needs the user's decision, or null. */
function pendingFrom(messages: AgentMessage[], agent: Agent): PendingApproval | null {
  for (const call of openCalls(messages)) {
    const mode = resolveToolMode(call.name, agent.policy, agent.defaultMode);
    if (mode === "ask" || mode === "ask-edit") return { callId: call.id, name: call.name, args: call.args, mode };
  }
  return null;
}

async function finishTurn(
  username: string,
  agent: Agent,
  thread: AgentThread,
  messages: AgentMessage[],
): Promise<AgentTurnResult> {
  await saveMessages(username, thread.id, messages);
  const updated: AgentThread = { ...thread, updatedAt: new Date().toISOString() };
  const threads = await loadThreads(username);
  await saveThreads(username, sortThreads([updated, ...threads.filter((t) => t.id !== thread.id)]));
  return { thread: updated, messages, pending: pendingFrom(messages, agent) };
}

export async function loadAgentState(): Promise<ActionResult<AgentState>> {
  try {
    return { ok: true, data: await loadState(await currentUsername()) };
  } catch (cause) {
    return fail(errorText(cause, "Saved agents could not be read."));
  }
}

/** Creates or updates an agent. Tokens left blank keep the stored token. */
export async function saveAgentDraft(draft: AgentDraft): Promise<ActionResult<AgentState>> {
  const problems = validateDraft(draft);
  if (problems.length > 0) return fail(problems.join(" "));
  if (draft.servers.some((server) => !server.id || server.id.length > ID_CHARS)) return fail("A server entry is invalid. Remove it and add it again.");
  if (draft.id !== null && draft.id.length > ID_CHARS) return fail("This agent could not be saved.");
  try {
    const username = await currentUsername();
    const [agents, secrets] = await Promise.all([loadAgents(username), loadSecrets(username)]);
    const id = draft.id ?? newId();
    const existing = agents.find((agent) => agent.id === id);
    const now = Date.now();
    const agentSecrets: Record<string, string> = {};

    const servers = draft.servers.map((server: AgentServerDraft) => {
      if (server.token.trim()) {
        agentSecrets[server.id] = sealToken(server.token);
      } else if (secrets[id]?.[server.id]) {
        agentSecrets[server.id] = secrets[id][server.id];
      }
      return {
        id: server.id,
        name: server.name.trim(),
        url: server.url.trim(),
        hasToken: Boolean(agentSecrets[server.id]),
      };
    });

    const policy: Record<string, ToolMode> = {};
    for (const [tool, mode] of Object.entries(draft.policy)) {
      if (TOOL_MODES.includes(mode)) policy[tool] = mode;
    }

    const agent = normalizeAgent({
      id,
      name: draft.name.trim(),
      description: draft.description.trim(),
      systemPrompt: draft.systemPrompt.trim(),
      llm: { model: draft.model.trim(), temperature: draft.temperature, maxSteps: draft.maxSteps },
      servers,
      policy,
      defaultMode: draft.defaultMode,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    if (!agent) return fail("This agent could not be saved.");

    const next = existing ? agents.map((item) => (item.id === id ? agent : item)) : [...agents, agent];
    await saveAgents(username, next);
    await saveSecrets(username, { ...secrets, [id]: agentSecrets });
    return { ok: true, data: await loadState(username) };
  } catch (cause) {
    return fail(errorText(cause, "This agent could not be saved."));
  }
}

export async function deleteAgent(agentId: string): Promise<ActionResult<AgentState>> {
  try {
    const username = await currentUsername();
    const [agents, threads, secrets] = await Promise.all([loadAgents(username), loadThreads(username), loadSecrets(username)]);
    for (const thread of threads.filter((t) => t.agentId === agentId)) {
      await saveMessages(username, thread.id, []);
    }
    await saveAgents(username, agents.filter((agent) => agent.id !== agentId));
    await saveThreads(username, threads.filter((thread) => thread.agentId !== agentId));
    const remaining = { ...secrets };
    delete remaining[agentId];
    await saveSecrets(username, remaining);
    return { ok: true, data: await loadState(username) };
  } catch (cause) {
    return fail(errorText(cause, "The agent could not be deleted."));
  }
}

/** Lists the tools of the servers in an editor draft, so the policy can be set per tool. */
export async function discoverAgentTools(input: { agentId: string | null; servers: AgentServerDraft[] }): Promise<ActionResult<ToolListing[]>> {
  for (const server of input.servers) {
    if (!server.name.trim()) return fail("Every server needs a name before its tools can be listed.");
    if (!isHttpUrl(server.url)) return fail(`${server.name}: the URL must start with http:// or https://.`);
  }
  try {
    const username = await currentUsername();
    const listings: ToolListing[] = [];
    for (const server of input.servers) {
      const token = server.token.trim() || (input.agentId ? await readToken(username, input.agentId, server.id) : "");
      const session = await openMcpSession(server.url.trim(), token, server.name.trim());
      try {
        for (const tool of await session.listTools()) {
          listings.push({
            key: policyKey(server.name.trim(), tool.name),
            serverName: server.name.trim(),
            toolName: tool.name,
            description: tool.description ?? "",
          });
        }
      } finally {
        await session.close().catch(() => undefined);
      }
    }
    return { ok: true, data: listings };
  } catch (cause) {
    return fail(errorText(cause, "The tools could not be listed."));
  }
}

export async function loadAgentThread(agentId: string, threadId: string): Promise<ActionResult<AgentTurnResult>> {
  try {
    const username = await currentUsername();
    const state = await loadState(username);
    const agent = state.agents.find((item) => item.id === agentId);
    const thread = state.threads.find((item) => item.id === threadId && item.agentId === agentId);
    if (!agent || !thread) return fail("That chat no longer exists.");
    const messages = normalizeMessages(await loadMessages(username, threadId));
    return { ok: true, data: { thread, messages, pending: pendingFrom(messages, agent) } };
  } catch (cause) {
    return fail(errorText(cause, "That chat could not be opened."));
  }
}

/** Sends one user message. Returns when the turn finishes or a tool call needs approval. */
export async function sendAgentMessage(input: { agentId: string; threadId: string | null; text: string }): Promise<ActionResult<AgentTurnResult>> {
  const text = input.text.trim();
  if (!text) return fail("Type a message first.");
  if (text.length > MESSAGE_CHARS) return fail(`Keep messages under ${MESSAGE_CHARS} characters.`);
  try {
    const username = await currentUsername();
    const state = await loadState(username);
    const agent = state.agents.find((item) => item.id === input.agentId);
    if (!agent) return fail("This agent no longer exists.");

    let thread: AgentThread;
    let history: AgentMessage[] = [];
    if (input.threadId) {
      const existing = state.threads.find((item) => item.id === input.threadId && item.agentId === agent.id);
      if (!existing) return fail("That chat no longer exists.");
      thread = existing;
      history = normalizeMessages(await loadMessages(username, thread.id));
    } else {
      thread = createThread(agent.id, text);
    }

    const start = [...history, makeMessage("user", text)];
    const outcome = await withRuntime(username, agent, (deps) => advance(start, deps));
    return { ok: true, data: await finishTurn(username, agent, thread, outcome.messages) };
  } catch (cause) {
    return fail(errorText(cause, "The agent could not finish this turn."));
  }
}

/** Answers the tool call that is waiting. Then the turn continues until it finishes or pauses again. */
export async function respondToApproval(input: {
  agentId: string;
  threadId: string;
  callId: string;
  decision: { type: "approve"; args?: Record<string, unknown> } | { type: "deny" };
}): Promise<ActionResult<AgentTurnResult>> {
  try {
    const username = await currentUsername();
    const state = await loadState(username);
    const agent = state.agents.find((item) => item.id === input.agentId);
    const thread = state.threads.find((item) => item.id === input.threadId && item.agentId === input.agentId);
    if (!agent || !thread) return fail("That chat no longer exists.");
    const history = normalizeMessages(await loadMessages(username, thread.id));
    const outcome = await withRuntime(username, agent, async (deps) => {
      const after = await applyDecision(history, input.callId, input.decision, deps);
      return advance(after, deps);
    });
    return { ok: true, data: await finishTurn(username, agent, thread, outcome.messages) };
  } catch (cause) {
    return fail(errorText(cause, "The decision could not be applied."));
  }
}

export async function deleteAgentChat(threadId: string): Promise<ActionResult<void>> {
  try {
    const username = await currentUsername();
    const threads = await loadThreads(username);
    await saveThreads(username, threads.filter((thread) => thread.id !== threadId));
    await saveMessages(username, threadId, []);
    return { ok: true, data: undefined };
  } catch (cause) {
    return fail(errorText(cause, "That chat could not be deleted."));
  }
}

export async function loadAudit(): Promise<ActionResult<AuditEntry[]>> {
  try {
    const entries = await loadAuditLog(await currentUsername());
    return { ok: true, data: entries.slice(-200).reverse() };
  } catch (cause) {
    return fail(errorText(cause, "The audit log could not be read."));
  }
}

export async function clearAudit(): Promise<ActionResult<void>> {
  try {
    await clearAuditLog(await currentUsername());
    return { ok: true, data: undefined };
  } catch (cause) {
    return fail(errorText(cause, "The audit log could not be cleared."));
  }
}
