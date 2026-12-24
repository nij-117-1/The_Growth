/**
 * Server Actions for the node tools: AI suggestions, node chat, and branch synthesis. None of these
 * writes the map. Suggestions and syntheses go back to the editor, which saves what the learner keeps
 * through its normal version-checked save. The model sees the stored map, never client-sent context.
 */
"use server";

import { unstable_rethrow } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import { appendChat, deleteChats, readChat } from "../lib/chat-store";
import { getMap } from "../lib/db";
import { answerNodeQuestion, generateSuggestions, generateSynthesis, type NodeContext } from "../lib/generate";
import { chainTo } from "../lib/node-ops";
import { branchToMarkdown } from "../lib/outline";
import {
  CHAT_MESSAGE_MAX,
  ChatInputSchema,
  SuggestInputSchema,
  SYNTHESIS_MAX,
  type ActionResult,
  type ChatMessage,
  type Suggestion,
} from "../types";

async function result<T>(task: () => Promise<T>, fallback: string): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    unstable_rethrow(error); // A sign-in redirect must reach Next, not become an error message.
    return { ok: false, error: error instanceof Error ? error.message : fallback };
  }
}

async function loadNode(mapId: string, nodeId: string) {
  const { username } = await validateIdentity();
  const map = await getMap(username, mapId);
  if (!map) throw new Error("This map no longer exists.");
  const chain = chainTo(map.root, nodeId);
  if (!chain) throw new Error("That point no longer exists. Refresh the page and try again.");
  const node = chain[chain.length - 1];
  const siblings = chain.at(-2)?.subtopics ?? [];
  const context: NodeContext = {
    map_subject: map.subject,
    path_titles: chain.map((item) => item.title),
    existing_titles: [...node.subtopics, ...siblings.filter((item) => item.id !== node.id)].map((item) => item.title),
    notes: node.notes,
    summary: node.summary,
  };
  return { username, map, node, context };
}

export async function suggestBranchesAction(input: unknown): Promise<ActionResult<Suggestion[]>> {
  return result(async () => {
    const { mapId, nodeId, mode, depth, focus } = safeParse(SuggestInputSchema, input, "Invalid request");
    const { context } = await loadNode(mapId, nodeId);
    return generateSuggestions({ ...context, mode, depth, focus });
  }, "Could not get suggestions.");
}

export async function getNodeChatAction(mapId: string, nodeId: string): Promise<ActionResult<ChatMessage[]>> {
  return result(async () => {
    const { username } = await loadNode(mapId, nodeId);
    return readChat(username, mapId, nodeId);
  }, "Could not load the chat.");
}

export async function askNodeAction(input: unknown): Promise<ActionResult<ChatMessage[]>> {
  return result(async () => {
    const { mapId, nodeId, question } = safeParse(ChatInputSchema, input, "Invalid question");
    const { username, context } = await loadNode(mapId, nodeId);
    const history = await readChat(username, mapId, nodeId);
    const reply = await answerNodeQuestion({ ...context, history, question });
    const createdAt = new Date().toISOString();
    return appendChat(username, mapId, nodeId, [
      { id: crypto.randomUUID(), role: "user", content: question, createdAt, branches: [] },
      { id: crypto.randomUUID(), role: "assistant", content: reply.answer.slice(0, CHAT_MESSAGE_MAX), createdAt, branches: reply.branches },
    ]);
  }, "Could not get an answer.");
}

/** Clears the chats of the given nodes: on request, or after the nodes are removed from the map. */
export async function clearNodeChatsAction(mapId: string, nodeIds: string[]): Promise<ActionResult<null>> {
  return result(async () => {
    const { username } = await validateIdentity();
    await deleteChats(username, mapId, nodeIds.slice(0, 500));
    return null;
  }, "Could not clear the chat.");
}

export async function synthesiseBranchAction(mapId: string, nodeId: string): Promise<ActionResult<string>> {
  return result(async () => {
    const { map, node } = await loadNode(mapId, nodeId);
    if (!node.subtopics.length && !node.notes.trim()) {
      throw new Error("There is nothing to summarise yet. Add notes or branches first.");
    }
    const markdown = await generateSynthesis(map.subject, branchToMarkdown(node.title, node));
    return markdown.slice(0, SYNTHESIS_MAX);
  }, "Could not summarise this branch.");
}
