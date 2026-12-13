// src/features/tools/agent/lib/thread-model.ts
/** Chat history helpers: titles, ordering, and message creation. Pure functions only. */
import type { AgentMessage, AgentRole, AgentThread, ToolCall } from "../types";
import { newId } from "./agent-model";

const TITLE_CHARS = 48;

export function titleFrom(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (!flat) return "New chat";
  return flat.length > TITLE_CHARS ? `${flat.slice(0, TITLE_CHARS).trimEnd()}…` : flat;
}

export function createThread(agentId: string, text: string, now: string = new Date().toISOString()): AgentThread {
  return { id: newId(), agentId, title: titleFrom(text), createdAt: now, updatedAt: now };
}

export function makeMessage(role: AgentRole, content: string, extra: Partial<AgentMessage> = {}): AgentMessage {
  return { id: newId(), role, content, ...extra };
}

export function toolMessage(call: ToolCall, content: string, isError: boolean): AgentMessage {
  return makeMessage("tool", content, { toolCallId: call.id, toolName: call.name, isError });
}

export function formatUpdated(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
}

export function sortThreads(threads: AgentThread[]): AgentThread[] {
  return [...threads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function normalizeThreads(value: unknown): AgentThread[] {
  if (!Array.isArray(value)) return [];
  const epoch = new Date(0).toISOString();
  return sortThreads(
    value.flatMap((item): AgentThread[] => {
      if (!item || typeof item !== "object") return [];
      const raw = item as Record<string, unknown>;
      if (typeof raw.id !== "string" || !raw.id || typeof raw.agentId !== "string") return [];
      return [
        {
          id: raw.id,
          agentId: raw.agentId,
          title: typeof raw.title === "string" && raw.title.trim() ? raw.title : "New chat",
          createdAt: typeof raw.createdAt === "string" ? raw.createdAt : epoch,
          updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : epoch,
        },
      ];
    }),
  );
}

export function normalizeMessages(value: unknown): AgentMessage[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): AgentMessage[] => {
    if (!item || typeof item !== "object") return [];
    const raw = item as Partial<AgentMessage>;
    if (typeof raw.id !== "string" || (raw.role !== "user" && raw.role !== "assistant" && raw.role !== "tool")) return [];
    return [
      {
        id: raw.id,
        role: raw.role,
        content: typeof raw.content === "string" ? raw.content : "",
        ...(Array.isArray(raw.toolCalls) ? { toolCalls: raw.toolCalls as ToolCall[] } : {}),
        ...(typeof raw.toolCallId === "string" ? { toolCallId: raw.toolCallId } : {}),
        ...(typeof raw.toolName === "string" ? { toolName: raw.toolName } : {}),
        ...(raw.isError === true ? { isError: true } : {}),
      },
    ];
  });
}
