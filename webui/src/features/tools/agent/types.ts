// src/features/tools/agent/types.ts
/** Data shapes for the agent. Agents and chats are stored per user on the server. */

/** How a tool is gated: run freely, ask first, let the user edit arguments first, or never run. */
export type ToolMode = "auto" | "ask" | "ask-edit" | "deny";

export interface ToolSpec {
  name: string;
  description?: string;
  inputSchema: Record<string, unknown>;
}

export interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

export interface ToolOutput {
  text: string;
  isError: boolean;
}

export type AuditDecision = "auto" | "approved" | "edited" | "denied" | "policy-denied";
export type AuditOutcome = "ok" | "error" | "not-run";

export interface AuditEntry {
  id: string;
  at: number;
  agentId?: string;
  tool: string;
  args: Record<string, unknown>;
  decision: AuditDecision;
  outcome: AuditOutcome;
  resultPreview: string;
}

export type AgentRole = "user" | "assistant" | "tool";

export interface AgentMessage {
  id: string;
  role: AgentRole;
  content: string;
  toolCalls?: ToolCall[];
  toolCallId?: string;
  toolName?: string;
  isError?: boolean;
}

export interface CompletionResult {
  content: string;
  toolCalls: ToolCall[];
}

/** An MCP server attached to an agent. The bearer token stays on the server and is never sent back. */
export interface McpServer {
  id: string;
  name: string;
  url: string;
  hasToken: boolean;
}

/** Run settings for one agent. The chat API key and base URL come from Settings > AI. */
export interface AgentLlm {
  /** Optional model override. Empty uses the chat model from Settings > AI. */
  model: string;
  temperature: number;
  maxSteps: number;
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  llm: AgentLlm;
  servers: McpServer[];
  policy: Record<string, ToolMode>;
  defaultMode: ToolMode;
  createdAt: number;
  updatedAt: number;
}

export interface AgentThread {
  id: string;
  agentId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

/** A tool call waiting for the user's decision. */
export interface PendingApproval {
  callId: string;
  name: string;
  args: Record<string, unknown>;
  mode: "ask" | "ask-edit";
}

export type ApprovalDecision = { type: "approve"; args?: Record<string, unknown> } | { type: "deny" };

/** What the editor sends. Tokens are only ever sent in, never returned. */
export interface AgentServerDraft {
  id: string;
  name: string;
  url: string;
  /** Empty keeps the stored token. */
  token: string;
}

export interface AgentDraft {
  id: string | null;
  name: string;
  description: string;
  systemPrompt: string;
  model: string;
  temperature: number;
  maxSteps: number;
  servers: AgentServerDraft[];
  policy: Record<string, ToolMode>;
  defaultMode: ToolMode;
}

export interface AgentState {
  agents: Agent[];
  threads: AgentThread[];
}

export interface AgentTurnResult {
  thread: AgentThread;
  messages: AgentMessage[];
  pending: PendingApproval | null;
}

export interface ToolListing {
  /** Policy key, the same name the model sees, for example "docs__search". */
  key: string;
  serverName: string;
  toolName: string;
  description: string;
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
