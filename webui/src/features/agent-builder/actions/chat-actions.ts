// src/features/agent-builder/actions/chat-actions.ts
"use server";

/**
 * Server actions for the chat page: list, create, delete and load the
 * conversations of one agent. Every action runs under the signed-in user.
 */import { checkPlace } from "@/features/sessions/lib/place-check";
import type { SessionPlace } from "@/features/sessions/lib/session-place";
import { toAISdkMessages } from "@mastra/ai-sdk/ui";
import type { UIMessage } from "ai";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getA2AAgent } from "../lib/a2a-agent-store";
import { memoryResourceId, type AgentConfig } from "../lib/agent-store";
import { isAdminApprovalPayload } from "../lib/approval-policy";
import {
  branchOwnedThread,
  createOwnedThread,
  deleteOwnedThread,
  findOwnedThread,
  listOwnedThreads,
  renameOwnedThread,
  saveCompression,
  type ChatThread,
} from "../lib/chat-threads";
import { canvasOn } from "../lib/canvas-text";
import { diagramOn } from "../lib/diagram";
import { messageText } from "../lib/chat-export";
import { readConcepts, readSettings, replyKey, type KeyConcept } from "../lib/chat-extras";
import {
  contextStats,
  isCovered,
  MAX_SUMMARY_CHARS,
  MIN_MESSAGES_TO_COMPRESS,
  readCompression,
  transcriptOf,
  type ContextStats,
} from "../lib/compression";
import { getRuntimeAgent, getThreadMemory } from "../lib/mastra-runtime";
import { enabledPrebuiltIds } from "../lib/prebuilt-store";
import { agentsInSkill } from "../lib/skill-scope-store";
import { resolveAgent } from "../lib/resolve-agent";
import { summariseConversation } from "../lib/summarise";
import { readQuizAnswers, type QuizAnswers } from "../lib/workspace";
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
  /** Context use and compression of this conversation. Null for remote agents, which manage their own. */
  context: ChatContext | null;
  /** Per-chat settings, for agents that have them. */
  settings: Record<string, string>;
  /** Key concepts under replies, by message id. */
  concepts: Record<string, KeyConcept[]>;
  /** Whether the canvas is on for this chat. Null for remote agents, which cannot use it. */
  canvas: boolean | null;
  /** The same for diagrams. */
  diagram: boolean | null;
  quizAnswers: QuizAnswers;
}

export interface ChatContext extends ContextStats {
  compression: {
    summary: string;
    createdAt: string;
    /** Last message the summary covers, where the chat draws its divider. */
    throughMessageId?: string;
  } | null;
}

export type CompressionResult = { ok: true } | { ok: false; error: string };

async function currentUser() {
  const identity = await validateIdentity();
  return identity.username;
}

export async function listChatThreads(agentId: string): Promise<ChatThread[]> {
  return listOwnedThreads(agentId, await currentUser());
}

export async function createChatThread(agentId: string, place?: SessionPlace): Promise<ChatThread> {
  const username = await currentUser();
  const config = await resolveAgent(agentId, username);
  if (!config && !(await getA2AAgent(agentId))) throw new Error("This agent no longer exists.");
  if (config?.owner && !config.personal && !(await enabledPrebuiltIds(username)).has(agentId)) {
    throw new Error("This agent is turned off. Turn it on to start a chat.");
  }
  if (!(await agentsInSkill(username))(agentId)) throw new Error("This agent is turned off for this skill.");
  // A remote agent cannot be told the place, so its chats have none.
  return createOwnedThread(agentId, username, config ? await checkPlace(username, place ?? null) : null);
}

/**
 * Branches a conversation before its `userOrdinal`-th user message. Returns the new
 * branch, which the browser opens and sends the edited or regenerated message into.
 */
export async function branchChatThread(agentId: string, threadId: string, userOrdinal: number): Promise<ChatThread> {
  if (!Number.isInteger(userOrdinal) || userOrdinal < 0) throw new Error("Choose a message to branch from.");
  const username = await currentUser();
  if (!(await resolveAgent(agentId, username))) throw new Error("Branching is available only for agents, not remote A2A agents.");
  return branchOwnedThread(agentId, threadId, username, userOrdinal);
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
    // resourceId is "<agentId>:<username>" (memoryResourceId).
    const agent = await getRuntimeAgent(config, resourceId.slice(config.id.length + 1));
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
  const empty: ChatHistory = { messages: [], adminPendingToolCallIds: [], feedback: {}, feedbackReasons: {}, context: null, settings: {}, concepts: {}, canvas: null, diagram: null, quizAnswers: {} };

  const config = await resolveAgent(agentId, resourceId);
  const remote = config ? undefined : await getA2AAgent(agentId);
  if ((!config && !remote) || !(await findOwnedThread(agentId, threadId, resourceId))) return empty;

  const memoryResource = memoryResourceId(agentId, resourceId);
  const { messages } = await getThreadMemory().recall({ threadId, resourceId: memoryResource, perPage: false });
  const thread = await findOwnedThread(agentId, threadId, resourceId);
  const history = toAISdkMessages(messages, { version: "v7" });
  const feedback = await listFeedback(memoryResource, threadId);
  const feedbackReasons = await listFeedbackReasons(memoryResource, threadId);
  if (!config) return { ...empty, messages: history, feedback, feedbackReasons };

  const settings = readSettings(thread?.metadata);
  const saved = readConcepts(thread?.metadata);
  const concepts = Object.fromEntries(
    history.flatMap((message) => {
      const found = message.role === "assistant" ? saved[replyKey(messageText(message).trim())] : undefined;
      return found ? [[message.id, found]] : [];
    }),
  );

  const compression = readCompression(thread?.metadata);
  const covered = messages.filter((message) => isCovered(message, compression));
  const context: ChatContext = {
    ...contextStats(messages, compression),
    compression: compression && {
      summary: compression.summary,
      createdAt: compression.createdAt,
      throughMessageId: toAISdkMessages(covered, { version: "v7" }).at(-1)?.id,
    },
  };

  const paused = await listPausedToolCalls(config, threadId, memoryResource);
  return { ...applyPausedToolCalls(history, paused), feedback, feedbackReasons, context, settings, concepts, canvas: canvasOn(thread?.metadata, config.canvasEnabled), diagram: diagramOn(thread?.metadata, config.diagramEnabled), quizAnswers: readQuizAnswers(thread?.metadata) };
}

/** The signed-in user's conversation with a saved agent, or an error to show. */
async function ownSavedAgentThread(agentId: string, threadId: string) {
  const username = await currentUser();
  const config = await resolveAgent(agentId, username);
  if (!config) return { error: "Compression is available only for agents on this server." };
  const thread = await findOwnedThread(agentId, threadId, username);
  if (!thread) return { error: "This conversation no longer exists." };
  return { config, thread, resourceId: memoryResourceId(agentId, username) };
}

/** Summarises the conversation so far. Later messages are answered from the summary. */
export async function compressChat(agentId: string, threadId: string): Promise<CompressionResult> {
  const found = await ownSavedAgentThread(agentId, threadId);
  if ("error" in found) return { ok: false, error: found.error! };
  const { config, thread, resourceId } = found;

  if ((await listPausedToolCalls(config, threadId, resourceId)).length > 0) {
    return { ok: false, error: "A tool call is waiting for approval. Compress after it is decided." };
  }

  try {
    const { messages } = await getThreadMemory().recall({ threadId, resourceId, perPage: false });
    const previous = readCompression(thread.metadata);
    const fresh = messages.filter((message) => !isCovered(message, previous));
    const last = fresh.at(-1);
    if (!last || fresh.length < MIN_MESSAGES_TO_COMPRESS) {
      return { ok: false, error: "This conversation is too short to compress." };
    }
    const summary = await summariseConversation(config, transcriptOf(fresh), previous?.summary);
    await saveCompression(thread, {
      summary,
      upTo: new Date(last.createdAt).toISOString(),
      createdAt: new Date().toISOString(),
    });
    return { ok: true };
  } catch (error) {
    console.error("Could not compress the conversation", error);
    return { ok: false, error: error instanceof Error ? error.message : "Could not compress the conversation." };
  }
}

/** Replaces the summary text with the user's correction. */
export async function updateChatSummary(agentId: string, threadId: string, summary: string): Promise<CompressionResult> {
  const clean = summary.trim();
  if (!clean) return { ok: false, error: "The summary is empty. Remove the compression instead." };
  if (clean.length > MAX_SUMMARY_CHARS) return { ok: false, error: `Keep the summary under ${MAX_SUMMARY_CHARS} characters.` };
  const found = await ownSavedAgentThread(agentId, threadId);
  if ("error" in found) return { ok: false, error: found.error! };
  const current = readCompression(found.thread.metadata);
  if (!current) return { ok: false, error: "This conversation is not compressed." };
  await saveCompression(found.thread, { ...current, summary: clean });
  return { ok: true };
}

/** Drops the summary, so the model is sent the recent messages again. */
export async function removeChatCompression(agentId: string, threadId: string): Promise<CompressionResult> {
  const found = await ownSavedAgentThread(agentId, threadId);
  if ("error" in found) return { ok: false, error: found.error! };
  await saveCompression(found.thread, null);
  return { ok: true };
}
