// src/features/agent-builder/actions/chat-actions.ts
"use server";

/**
 * Server actions for the chat page: list, create, delete and load the
 * conversations of one agent. Every action runs under the signed-in user.
 */
import { toAISdkMessages } from "@mastra/ai-sdk/ui";
import type { UIMessage } from "ai";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getA2AAgent } from "../lib/a2a-agent-store";
import { getAgent, memoryResourceId, type AgentConfig } from "../lib/agent-store";
import { isAdminApprovalPayload } from "../lib/approval-policy";
import {
  branchOwnedThread,
  createOwnedThread,
  deleteOwnedThread,
  findOwnedThread,
  listOwnedThreads,
  renameOwnedThread,
  type ChatThread,
} from "../lib/chat-threads";
import { getRuntimeAgent, getThreadMemory } from "../lib/mastra-runtime";
import {
  isFeedbackReason,
  listFeedback,
  listFeedbackReasons,
  saveFeedback,
  type FeedbackReason,
  type FeedbackRating,
} from "../lib/message-feedback";

/** Most conversations a single search reads. Older ones beyond this are not searched. */
const SEARCH_THREAD_LIMIT = 100;
const TITLE_MAX = 80;

export interface ChatHistory {
  messages: UIMessage[];
  /** Tool call IDs paused for an admin. They show as waiting until a decision. */
  adminPendingToolCallIds: string[];
  /** The user's thumbs up or down on replies, by message id. */
  feedback: Record<string, FeedbackRating>;
  /** Why a thumbs-down reply was rated down, by message id. */
  feedbackReasons: Record<string, FeedbackReason>;
}

async function currentUser() {
  const identity = await validateIdentity();
  return identity.username;
}

export async function listChatThreads(agentId: string): Promise<ChatThread[]> {
  return listOwnedThreads(agentId, await currentUser());
}

export async function createChatThread(agentId: string): Promise<ChatThread> {
  if (!(await getAgent(agentId)) && !(await getA2AAgent(agentId))) throw new Error("This agent no longer exists.");
  return createOwnedThread(agentId, await currentUser());
}

/**
 * Branches a conversation before its `userOrdinal`-th user message. Returns the new
 * branch, which the browser opens and sends the edited or regenerated message into.
 */
export async function branchChatThread(agentId: string, threadId: string, userOrdinal: number): Promise<ChatThread> {
  if (!Number.isInteger(userOrdinal) || userOrdinal < 0) throw new Error("Choose a message to branch from.");
  if (!(await getAgent(agentId))) throw new Error("Branching is available only for agents, not remote A2A agents.");
  return branchOwnedThread(agentId, threadId, await currentUser(), userOrdinal);
}

export async function deleteChatThread(agentId: string, threadId: string): Promise<void> {
  const removed = await deleteOwnedThread(agentId, threadId, await currentUser());
  if (!removed) throw new Error("This conversation no longer exists.");
}

export async function renameChatThread(agentId: string, threadId: string, title: string): Promise<ChatThread> {
  const clean = title.trim().replace(/\s+/g, " ");
  if (!clean) throw new Error("Enter a title for the conversation.");
  if (Array.from(clean).length > TITLE_MAX) throw new Error(`Titles can be up to ${TITLE_MAX} characters.`);
  return renameOwnedThread(agentId, threadId, await currentUser(), clean);
}

/**
 * Ids of the user's conversations for this agent whose saved messages contain the
 * text (case-insensitive). Reads at most SEARCH_THREAD_LIMIT conversations, newest first.
 */
export async function searchChatThreads(agentId: string, query: string): Promise<string[]> {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) return [];

  const username = await currentUser();
  const resourceId = memoryResourceId(agentId, username);
  const memory = getThreadMemory();
  const threads = (await listOwnedThreads(agentId, username)).slice(0, SEARCH_THREAD_LIMIT);

  const matches: string[] = [];
  for (const thread of threads) {
    const { messages } = await memory.recall({ threadId: thread.id, resourceId, perPage: false });
    const text = toAISdkMessages(messages, { version: "v7" })
      .flatMap((message) => message.parts)
      .flatMap((part) => (part.type === "text" ? [part.text] : []))
      .join("\n")
      .toLowerCase();
    if (text.includes(needle)) matches.push(thread.id);
  }
  return matches;
}

/** Records a thumbs up or down on one reply (null clears it). Only the conversation's owner can rate it. */
export async function setMessageFeedback(
  agentId: string,
  threadId: string,
  messageId: string,
  rating: FeedbackRating | null,
  reason: FeedbackReason | null = null,
): Promise<void> {
  if (!messageId || messageId.length > 200) throw new Error("This reply can't be rated.");
  if (rating !== null && rating !== "up" && rating !== "down") throw new Error("Choose thumbs up or down.");
  if (reason !== null && !isFeedbackReason(reason)) throw new Error("Choose a reason from the list.");
  const username = await currentUser();
  if (!(await findOwnedThread(agentId, threadId, username))) throw new Error("This conversation no longer exists.");
  await saveFeedback(memoryResourceId(agentId, username), threadId, messageId, rating, reason);
}

interface PausedToolCall {
  runId: string;
  toolCallId: string;
  toolName: string;
  requiresApproval: boolean;
  args: unknown;
  suspendPayload: unknown;
}

/** Tool calls the agent is paused on in this thread. Empty if the agent runtime can't load. */
async function listPausedToolCalls(config: AgentConfig, threadId: string, resourceId: string) {
  try {
    const agent = await getRuntimeAgent(config);
    const { runs } = await agent.listSuspendedRuns({ threadId, resourceId });
    return runs.flatMap((run) =>
      run.toolCalls.flatMap((call): PausedToolCall[] =>
        call.toolCallId && call.toolName
          ? [{ runId: run.runId, toolCallId: call.toolCallId, toolName: call.toolName, requiresApproval: call.requiresApproval, args: call.args, suspendPayload: call.suspendPayload }]
          : [],
      ),
    );
  } catch (error) {
    console.error("Could not read paused tool calls", error);
    return [];
  }
}

/**
 * Marks paused tool calls on the saved history. A user approval becomes an
 * approval request the chat can answer. A call waiting for an admin shows as in
 * progress. Calls missing from the saved history are added to the last reply.
 */
function applyPausedToolCalls(messages: UIMessage[], paused: PausedToolCall[]) {
  const adminPendingToolCallIds: string[] = [];

  for (const call of paused) {
    const isAdminWait = !call.requiresApproval && isAdminApprovalPayload(call.suspendPayload);
    if (!call.requiresApproval && !isAdminWait) continue;

    const approvalId = `${call.runId}::${call.toolCallId}`;
    const type = `tool-${call.toolName}`;
    const existing = messages
      .flatMap((message) => message.parts)
      .find((part) => "toolCallId" in part && part.toolCallId === call.toolCallId);

    if (isAdminWait) adminPendingToolCallIds.push(call.toolCallId);

    if (existing) {
      if (call.requiresApproval) {
        Object.assign(existing, { state: "approval-requested", approval: { id: approvalId } });
      } else {
        Object.assign(existing, { state: "input-available", input: call.args });
      }
      continue;
    }

    const part = call.requiresApproval
      ? { type, toolCallId: call.toolCallId, state: "approval-requested", input: call.args, approval: { id: approvalId } }
      : { type, toolCallId: call.toolCallId, state: "input-available", input: call.args };

    const last = messages.at(-1);
    if (last?.role === "assistant") {
      last.parts.push(part as UIMessage["parts"][number]);
    } else {
      messages.push({ id: `paused-${call.runId}`, role: "assistant", parts: [part as UIMessage["parts"][number]] });
    }
  }

  return { messages, adminPendingToolCallIds };
}

export async function loadChatMessages(agentId: string, threadId: string): Promise<ChatHistory> {
  const resourceId = await currentUser();
  const empty: ChatHistory = { messages: [], adminPendingToolCallIds: [], feedback: {}, feedbackReasons: {} };

  const config = await getAgent(agentId);
  const remote = config ? undefined : await getA2AAgent(agentId);
  if ((!config && !remote) || !(await findOwnedThread(agentId, threadId, resourceId))) return empty;

  const memoryResource = memoryResourceId(agentId, resourceId);
  const { messages } = await getThreadMemory().recall({ threadId, resourceId: memoryResource, perPage: false });
  const history = toAISdkMessages(messages, { version: "v7" });
  const feedback = await listFeedback(memoryResource, threadId);
  const feedbackReasons = await listFeedbackReasons(memoryResource, threadId);
  if (!config) return { messages: history, adminPendingToolCallIds: [], feedback, feedbackReasons };

  const paused = await listPausedToolCalls(config, threadId, memoryResource);
  return { ...applyPausedToolCalls(history, paused), feedback, feedbackReasons };
}
