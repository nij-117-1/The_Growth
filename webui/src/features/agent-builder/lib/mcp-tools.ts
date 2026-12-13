// src/features/agent-builder/lib/mcp-tools.ts
/**
 * Connects to remote MCP servers (Streamable HTTP) to list their tools for the
 * setup form, and to load only the tools an agent has selected at chat time.
 */

import { randomUUID } from "node:crypto";
import { MCPClient, type MastraMCPServerDefinition } from "@mastra/mcp";
import type { McpServerConfig } from "./agent-store";

const DISCOVERY_TIMEOUT_MS = 15_000;

export interface DiscoveredTool {
  key: string;
  description: string;
}

function serverDefinition(url: string, token: string): MastraMCPServerDefinition {
  return {
    url: new URL(url),
    requestInit: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * listTools() skips servers that fail and returns what it could load, so a dead
 * server would look like one with no tools. listToolsWithErrors() reports the
 * failure, and this turns it into an exception.
 */
async function listOrThrow(client: MCPClient) {
  const result = await client.listToolsWithErrors();
  const failures = Object.entries(result.errors);
  if (failures.length > 0) {
    throw new Error(failures.map(([name, message]) => `${name}: ${message.split("\n")[0]}`).join("; "));
  }
  return result;
}

/** Lists the tools one MCP server exposes. Throws if the server can't be reached. */
export async function discoverTools(
  server: Pick<McpServerConfig, "name" | "url" | "token">,
): Promise<DiscoveredTool[]> {
  const client = new MCPClient({
    id: `discover-${randomUUID()}`,
    servers: { [server.name]: serverDefinition(server.url, server.token) },
  });

  try {
    const { tools } = await withTimeout(
      listOrThrow(client),
      DISCOVERY_TIMEOUT_MS,
      `Timed out after ${DISCOVERY_TIMEOUT_MS / 1000}s connecting to ${server.url}`,
    );
    return Object.entries(tools).map(([key, tool]) => ({
      key,
      description: (tool as { description?: string }).description ?? "",
    }));
  } finally {
    await client.disconnect();
  }
}

/**
 * Returns the selected tools across an agent's MCP servers. The returned client
 * must stay connected while the tools are in use; disconnect it when the agent
 * is rebuilt. Throws if a server fails.
 */
export async function loadSelectedTools(servers: McpServerConfig[]) {
  const active = servers.filter((server) => server.tools.length > 0);
  if (active.length === 0) return { tools: {}, client: undefined };

  const selected = new Set(active.flatMap((server) => server.tools));
  const client = new MCPClient({
    id: `agent-${randomUUID()}`,
    servers: Object.fromEntries(active.map((server) => [server.name, serverDefinition(server.url, server.token)])),
  });

  try {
    const { tools: all } = await listOrThrow(client);
    const tools = Object.fromEntries(Object.entries(all).filter(([key]) => selected.has(key)));
    return { tools, client };
  } catch (error) {
    await client.disconnect();
    throw error;
  }
}
