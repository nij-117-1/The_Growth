/**
 * Server Actions for the node tools: AI suggestions, node chat, and branch synthesis. None of these
 * writes the map. Suggestions and syntheses go back to the editor, which saves what the learner keeps
 * through its normal version-checked save. The model sees the stored map, never client-sent context.
 */
"use server";

import { unstable_rethrow } from "next/navigation";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import { appendChat, chatKey, deleteChats, readChat } from "../lib/chat-store";
import { getMap, setMapGuide } from "../lib/db";
import { answerQuestion, generateSuggestions, generateSynthesis, type NodeContext } from "../lib/generate";
import { ensureGuide, writeGuide } from "../lib/guide";
import { chainTo } from "../lib/node-ops";
import { branchToMarkdown } from "../lib/outline";
import {
  CHAT_MESSAGE_MAX,
  ChatInputSchema,
  GUIDE_MAX,
  MAX_SELECTION,
  SuggestInputSchema,
  SYNTHESIS_MAX,
  type ActionResult,
  type ChatMessage,
  type ChatReply,
  type KnowledgeMap,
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

async function loadMap(mapId: string) {
  const { username } = await validateIdentity();
  const map = await getMap(username, mapId);
  if (!map) throw new Error("This map no longer exists.");
  return { username, map };
}

function nodeContext(map: KnowledgeMap, nodeId: string) {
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
    guide: map.guide,
  };
  return { node, context };
}

async function loadNode(mapId: string, nodeId: string) {
  const { username, map } = await loadMap(mapId);
  return { username, map, ...nodeContext(map, nodeId) };
}

export async function suggestBranchesAction(input: unknown): Promise<ActionResult<Suggestion[]>> {
  return result(async () => {
    const { mapId, nodeId, mode, depth, focus } = safeParse(SuggestInputSchema, input, "Invalid request");
    const { username, map, context } = await loadNode(mapId, nodeId);
    const guide = await ensureGuide(username, map);
    return generateSuggestions({ ...context, guide, mode, depth, focus });
  }, "Could not get suggestions.");
}

export async function getChatAction(mapId: string, nodeIds: string[]): Promise<ActionResult<ChatMessage[]>> {
  return result(async () => {
    const ids = nodeIds.slice(0, MAX_SELECTION);
    const { username, map } = await loadMap(mapId);
    for (const id of ids) nodeContext(map, id);
    return readChat(username, mapId, chatKey(ids));
  }, "Could not load the chat.");
}

export async function askAction(input: unknown): Promise<ActionResult<ChatReply>> {
  return result(async () => {
    const { mapId, nodeIds, question } = safeParse(ChatInputSchema, input, "Invalid question");
    const { username, map } = await loadMap(mapId);
    const points = nodeIds.map((id) => nodeContext(map, id).context);
    const key = chatKey(nodeIds);
    const history = await readChat(username, mapId, key);
    const guide = await ensureGuide(username, map);
    const reply = await answerQuestion({ map_subject: map.subject, guide, points, history, question });
    const createdAt = new Date().toISOString();
    const messages = await appendChat(username, mapId, key, [
      { id: crypto.randomUUID(), role: "user", content: question, createdAt, branches: [], proposals: [] },
      {
        id: crypto.randomUUID(),
        role: "assistant",
        content: reply.answer.slice(0, CHAT_MESSAGE_MAX),
        createdAt,
        branches: [],
        proposals: reply.proposals,
      },
    ]);
    return { messages, addNow: reply.addNow };
  }, "Could not get an answer.");
}

/** The map's tutor guide, writing it first when there is none or `rewrite` is set. */
export async function mapGuideAction(mapId: string, rewrite = false): Promise<ActionResult<string>> {
  return result(async () => {
    const { username, map } = await loadMap(mapId);
    return rewrite || !map.guide.trim() ? writeGuide(username, map) : map.guide;
  }, "Could not write the guide.");
}

export async function saveMapGuideAction(mapId: string, guide: string): Promise<ActionResult<string>> {
  return result(async () => {
    const { username } = await loadMap(mapId);
    const next = String(guide).trim().slice(0, GUIDE_MAX);
    await setMapGuide(username, mapId, next);
    return next;
  }, "Could not save the guide.");
}

/** Clears the chats of the given nodes: on request, or after the nodes are removed from the map. */
export async function clearNodeChatsAction(mapId: string, nodeIds: string[], pointsRemoved = false): Promise<ActionResult<null>> {
  return result(async () => {
    const { username } = await validateIdentity();
    await deleteChats(username, mapId, nodeIds.slice(0, 500), pointsRemoved);
    return null;
  }, "Could not clear the chat.");
}

export async function synthesiseBranchAction(mapId: string, nodeId: string): Promise<ActionResult<string>> {
  return result(async () => {
    const { map, node } = await loadNode(mapId, nodeId);
    if (!node.subtopics.length && !node.notes.trim()) {
      throw new Error("There is nothing to summarise yet. Add notes or branches first.");
    }
    const markdown = await generateSynthesis(map.subject, branchToMarkdown(node.title, node), map.guide);
    return markdown.slice(0, SYNTHESIS_MAX);
  }, "Could not summarise this branch.");
}
