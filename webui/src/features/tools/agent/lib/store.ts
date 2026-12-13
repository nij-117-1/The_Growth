// src/features/tools/agent/lib/store.ts
/**
 * Per-user storage for agents, chats, the audit log, and MCP tokens. Server-only.
 * MCP tokens are encrypted with the same AES-GCM helper as AI keys and never leave the server.
 */
import "server-only";
import { decryptSecret, encryptSecret } from "@/features/ai/lib/crypto";
import { readUserData, writeUserData } from "@/features/user-data/lib/user-data-store";
import type { Agent, AgentMessage, AgentThread, AuditEntry } from "../types";
import { normalizeAgent } from "./agent-model";
import { appendToLog } from "./audit-model";
import { normalizeMessages, normalizeThreads } from "./thread-model";

const AGENTS_NS = "agents";
const THREADS_NS = "agent-threads";
const AUDIT_NS = "agent-audit";
const SECRETS_NS = "agent-secrets";

/** agentId -> serverId -> encrypted token */
type SecretsMap = Record<string, Record<string, string>>;

function messagesNs(threadId: string): string {
  return `agent-msgs-${threadId}`;
}

export async function loadAgents(username: string): Promise<Agent[]> {
  const raw = await readUserData<unknown>(username, AGENTS_NS, []);
  if (!Array.isArray(raw)) return [];
  return raw.map(normalizeAgent).filter((agent): agent is Agent => agent !== null);
}

export async function saveAgents(username: string, agents: Agent[]): Promise<void> {
  await writeUserData(username, AGENTS_NS, agents);
}

export async function loadThreads(username: string): Promise<AgentThread[]> {
  return normalizeThreads(await readUserData<unknown>(username, THREADS_NS, []));
}

export async function saveThreads(username: string, threads: AgentThread[]): Promise<void> {
  await writeUserData(username, THREADS_NS, threads);
}

export async function loadMessages(username: string, threadId: string): Promise<AgentMessage[]> {
  return normalizeMessages(await readUserData<unknown>(username, messagesNs(threadId), []));
}

export async function saveMessages(username: string, threadId: string, messages: AgentMessage[]): Promise<void> {
  await writeUserData(username, messagesNs(threadId), messages);
}

export async function loadSecrets(username: string): Promise<SecretsMap> {
  const raw = await readUserData<unknown>(username, SECRETS_NS, {});
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as SecretsMap) : {};
}

export async function saveSecrets(username: string, secrets: SecretsMap): Promise<void> {
  await writeUserData(username, SECRETS_NS, secrets);
}

/** Returns the decrypted bearer token for one server, or "" when none is stored. */
export async function readToken(username: string, agentId: string, serverId: string): Promise<string> {
  const encrypted = (await loadSecrets(username))[agentId]?.[serverId];
  return encrypted ? decryptSecret(encrypted) : "";
}

export function sealToken(token: string): string {
  return encryptSecret(token.trim());
}

export async function loadAuditLog(username: string): Promise<AuditEntry[]> {
  const raw = await readUserData<unknown>(username, AUDIT_NS, []);
  return Array.isArray(raw) ? (raw as AuditEntry[]) : [];
}

export async function appendAudit(username: string, entry: AuditEntry): Promise<void> {
  const current = await loadAuditLog(username);
  await writeUserData(username, AUDIT_NS, appendToLog(current, entry));
}

export async function clearAuditLog(username: string): Promise<void> {
  await writeUserData(username, AUDIT_NS, []);
}
