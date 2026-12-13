// src/features/agent-builder/lib/a2a-client.ts
/**
 * Minimal A2A (protocol 1.0) client over JSON-RPC: fetches an agent card and
 * sends one user message. Runs on the server only, so the browser never calls
 * remote agents directly.
 */

import { randomUUID } from "node:crypto";
import type { A2ASkill } from "./a2a-agent-store";

const PROTOCOL_VERSION = "1.0";
const CARD_PATH = "/.well-known/agent-card.json";
const REQUEST_TIMEOUT_MS = 120_000;
const TERMINAL_STATES = new Set([
  "TASK_STATE_COMPLETED",
  "TASK_STATE_FAILED",
  "TASK_STATE_CANCELED",
  "TASK_STATE_REJECTED",
]);

export interface FetchedAgentCard {
  endpointUrl: string;
  name: string;
  description: string;
  version: string;
  skills: A2ASkill[];
}

export interface A2AReply {
  /** Set while the remote task is still open, so the next message can continue it. */
  openTaskId: string | null;
  /** True when the remote task is waiting for the user, e.g. an approve or reject. */
  waitingForInput: boolean;
  state: string;
  text: string;
}

interface AgentCardJson {
  name?: unknown;
  description?: unknown;
  version?: unknown;
  supportedInterfaces?: Array<{ url?: unknown; protocolBinding?: unknown; protocolVersion?: unknown }>;
  skills?: Array<{ id?: unknown; name?: unknown; description?: unknown }>;
}

interface Part {
  text?: unknown;
}

interface MessageJson {
  parts?: Part[];
}

interface TaskJson {
  id?: unknown;
  status?: { state?: unknown; message?: MessageJson };
  artifacts?: Array<{ parts?: Part[] }>;
}

/** Turns the address the user typed into the agent card URL. */
export function agentCardUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new Error("Enter a full address, such as http://localhost:8000.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("The address must start with http:// or https://.");
  }
  if (!url.pathname.endsWith(".json")) {
    url.pathname = `${url.pathname.replace(/\/$/, "")}${CARD_PATH}`;
  }
  url.hash = "";
  return url.toString();
}

function textOf(parts: Part[] | undefined): string {
  return (parts ?? [])
    .map((part) => (typeof part.text === "string" ? part.text : ""))
    .join("")
    .trim();
}

async function postJsonRpc(endpointUrl: string, method: string, params: unknown): Promise<unknown> {
  const response = await fetch(endpointUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json", "A2A-Version": PROTOCOL_VERSION },
    body: JSON.stringify({ jsonrpc: "2.0", id: randomUUID(), method, params }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`The A2A agent answered with HTTP ${response.status}.`);

  const body = (await response.json()) as { result?: unknown; error?: { message?: string } };
  if (body.error) throw new Error(body.error.message || "The A2A agent returned an error.");
  if (body.result === undefined) throw new Error("The A2A agent sent an empty reply.");
  return body.result;
}

export async function fetchAgentCard(sourceUrl: string): Promise<FetchedAgentCard> {
  const cardUrl = agentCardUrl(sourceUrl);
  let response: Response;
  try {
    response = await fetch(cardUrl, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new Error(`Could not reach ${cardUrl}.`);
  }
  if (!response.ok) throw new Error(`${cardUrl} returned HTTP ${response.status}.`);

  const card = (await response.json()) as AgentCardJson;
  const name = typeof card.name === "string" ? card.name.trim() : "";
  if (!name) throw new Error("The agent card has no name.");

  const interfaces = (card.supportedInterfaces ?? []).filter(
    (item) => item.protocolBinding === "JSONRPC" && typeof item.url === "string",
  );
  const preferred = interfaces.find((item) => item.protocolVersion === PROTOCOL_VERSION) ?? interfaces[0];
  if (!preferred || typeof preferred.url !== "string") {
    throw new Error("The agent card has no JSON-RPC interface.");
  }

  return {
    endpointUrl: preferred.url,
    name,
    description: typeof card.description === "string" ? card.description : "",
    version: typeof card.version === "string" ? card.version : "",
    skills: (card.skills ?? []).map((skill) => ({
      id: String(skill.id ?? ""),
      name: String(skill.name ?? ""),
      description: typeof skill.description === "string" ? skill.description : "",
    })),
  };
}

/** Sends one user message. Pass openTaskId to answer a task that is waiting for input. */
export async function sendA2AMessage({
  endpointUrl,
  contextId,
  openTaskId,
  text,
}: {
  endpointUrl: string;
  contextId: string;
  openTaskId: string | null;
  text: string;
}): Promise<A2AReply> {
  const message: Record<string, unknown> = {
    role: "ROLE_USER",
    messageId: randomUUID(),
    contextId,
    parts: [{ text }],
  };
  if (openTaskId) message.taskId = openTaskId;

  const result = (await postJsonRpc(endpointUrl, "SendMessage", { message })) as {
    task?: TaskJson;
    message?: MessageJson;
  };

  if (result.message) {
    return { openTaskId: null, waitingForInput: false, state: "TASK_STATE_COMPLETED", text: textOf(result.message.parts) };
  }

  const task = result.task;
  if (!task) throw new Error("The A2A agent sent an unexpected reply.");

  const state = typeof task.status?.state === "string" ? task.status.state : "";
  const taskId = typeof task.id === "string" ? task.id : null;
  const replyText =
    textOf(task.status?.message?.parts) ||
    (task.artifacts ?? []).map((artifact) => textOf(artifact.parts)).filter(Boolean).join("\n\n");

  return {
    openTaskId: taskId && !TERMINAL_STATES.has(state) ? taskId : null,
    waitingForInput: state === "TASK_STATE_INPUT_REQUIRED",
    state,
    text: replyText,
  };
}
