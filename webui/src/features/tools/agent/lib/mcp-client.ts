// src/features/tools/agent/lib/mcp-client.ts
/**
 * Minimal MCP client over Streamable HTTP, server-only. The React Native app used the MCP SDK on
 * the device; this package does not have it, so the JSON-RPC calls are written out here.
 * Redirects are refused so a bearer token is never sent to a host the user did not configure.
 */
import "server-only";
import type { ToolOutput, ToolSpec } from "../types";

const PROTOCOL_VERSION = "2025-06-18";
const TIMEOUT_MS = 20000;
const MAX_PAGES = 10;
const CLIENT_INFO = { name: "ai-trainer-webui", version: "1.0.0" };

export interface McpSession {
  listTools: () => Promise<ToolSpec[]>;
  callTool: (name: string, args: Record<string, unknown>) => Promise<ToolOutput>;
  close: () => Promise<void>;
}

interface JsonRpcMessage {
  id?: unknown;
  result?: unknown;
  error?: { message?: unknown };
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/** Picks the reply with the matching id from a text/event-stream body. Pure. */
export function pickFromSse(raw: string, id: number): JsonRpcMessage | null {
  const events = raw.split(/\r?\n\r?\n/);
  for (const event of events) {
    const data = event
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");
    if (!data) continue;
    try {
      const parsed = JSON.parse(data) as JsonRpcMessage | JsonRpcMessage[];
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const match = list.find((message) => message.id === id);
      if (match) return match;
    } catch {
      // Ignore events that are not JSON-RPC messages.
    }
  }
  return null;
}

export function textOf(content: unknown, serverName: string): string {
  if (!Array.isArray(content)) return "";
  const parts = content.flatMap((item: { type?: unknown; text?: unknown }) =>
    item.type === "text" && typeof item.text === "string" ? [item.text] : [],
  );
  return parts.length > 0 ? parts.join("\n") : `Server "${serverName}" returned no text content.`;
}

export async function openMcpSession(url: string, token: string, serverName: string): Promise<McpSession> {
  const host = hostOf(url);
  const state: { sessionId?: string; nextId: number } = { nextId: 1 };

  const post = async (body: Record<string, unknown>, id: number | null): Promise<unknown> => {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      "MCP-Protocol-Version": PROTOCOL_VERSION,
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (state.sessionId) headers["Mcp-Session-Id"] = state.sessionId;

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const sessionId = response.headers.get("mcp-session-id");
    if (sessionId) state.sessionId = sessionId;

    const raw = await response.text();
    if (!response.ok) {
      const detail = raw.trim().slice(0, 200);
      throw new Error(`${serverName}: ${host} returned ${response.status}${detail ? `. ${detail}` : ""}`);
    }
    if (id === null) return null;
    if (/^\s*<(!doctype|html)/i.test(raw)) {
      throw new Error(`${host} returned a web page, not an MCP server. Check the server URL.`);
    }

    const isStream = (response.headers.get("content-type") ?? "").includes("text/event-stream");
    let message: JsonRpcMessage | null = null;
    if (isStream) {
      message = pickFromSse(raw, id);
    } else {
      try {
        const parsed = JSON.parse(raw) as JsonRpcMessage | JsonRpcMessage[];
        message = (Array.isArray(parsed) ? parsed.find((item) => item.id === id) : parsed) ?? null;
      } catch {
        throw new Error(`${host} did not return an MCP response. Check the server URL.`);
      }
    }
    if (!message) throw new Error(`${serverName}: no reply to ${String(body.method)}.`);
    if (message.error) {
      const reason = typeof message.error.message === "string" ? message.error.message : "request failed";
      throw new Error(`${serverName}: ${reason}`);
    }
    return message.result;
  };

  const request = (method: string, params?: Record<string, unknown>) => {
    const id = state.nextId;
    state.nextId += 1;
    return post({ jsonrpc: "2.0", id, method, ...(params ? { params } : {}) }, id);
  };

  await request("initialize", { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: CLIENT_INFO });
  await post({ jsonrpc: "2.0", method: "notifications/initialized" }, null);

  return {
    async listTools() {
      const tools: ToolSpec[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < MAX_PAGES; page += 1) {
        const result = (await request("tools/list", cursor ? { cursor } : {})) as {
          tools?: Array<{ name?: unknown; description?: unknown; inputSchema?: unknown }>;
          nextCursor?: unknown;
        };
        for (const tool of result.tools ?? []) {
          if (typeof tool.name !== "string") continue;
          tools.push({
            name: tool.name,
            description: typeof tool.description === "string" ? tool.description : undefined,
            inputSchema: (tool.inputSchema as Record<string, unknown>) ?? { type: "object", properties: {} },
          });
        }
        cursor = typeof result.nextCursor === "string" ? result.nextCursor : undefined;
        if (!cursor) break;
      }
      return tools;
    },
    async callTool(name, args) {
      const result = (await request("tools/call", { name, arguments: args })) as { content?: unknown; isError?: unknown };
      return { text: textOf(result.content, serverName), isError: result.isError === true };
    },
    async close() {
      if (!state.sessionId) return;
      const headers: Record<string, string> = { "Mcp-Session-Id": state.sessionId, "MCP-Protocol-Version": PROTOCOL_VERSION };
      if (token) headers.Authorization = `Bearer ${token}`;
      await fetch(url, { method: "DELETE", headers, redirect: "error", signal: AbortSignal.timeout(5000) }).catch(() => undefined);
    },
  };
}
