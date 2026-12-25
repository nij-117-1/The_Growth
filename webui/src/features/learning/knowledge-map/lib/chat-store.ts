/**
 * Node chats, one file per user. Kept apart from the maps so a chat never bumps a map's version or
 * makes each map save larger. Server-only.
 */
import "server-only";
import { z } from "zod";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { CHAT_KEEP, ChatMessageSchema, type ChatMessage } from "../types";

const NAMESPACE = "knowledge-map-chats";

/** mapId, then nodeId, then messages oldest first. */
type ChatFile = Record<string, Record<string, unknown>>;

const messagesSchema = z.array(ChatMessageSchema);

function parse(value: unknown): ChatMessage[] {
  const parsed = messagesSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

/** The key a chat is stored under: the point's id, or the sorted ids of a selection. */
export function chatKey(nodeIds: string[]): string {
  return nodeIds.length === 1 ? nodeIds[0] : `sel:${[...nodeIds].sort().join(",")}`;
}

export async function readChat(username: string, mapId: string, nodeId: string): Promise<ChatMessage[]> {
  const file = await readUserData<ChatFile>(username, NAMESPACE, {});
  return parse(file[mapId]?.[nodeId]);
}

export async function appendChat(username: string, mapId: string, nodeId: string, added: ChatMessage[]): Promise<ChatMessage[]> {
  let next: ChatMessage[] = [];
  await updateUserData<ChatFile>(username, NAMESPACE, {}, (file) => {
    next = [...parse(file[mapId]?.[nodeId]), ...added].slice(-CHAT_KEEP);
    return { ...file, [mapId]: { ...file[mapId], [nodeId]: next } };
  });
  return next;
}

/** Removes the chats of some nodes, or every chat of a map when `nodeIds` is left out. */
export async function deleteChats(username: string, mapId: string, nodeIds?: string[], pointsRemoved = false): Promise<void> {
  await updateUserData<ChatFile>(username, NAMESPACE, {}, (file) => {
    const next = { ...file };
    if (!nodeIds) delete next[mapId];
    else if (next[mapId]) {
      const nodes = { ...next[mapId] };
      for (const id of nodeIds) delete nodes[id];
      // A chat about several points goes when one of them is removed, not when one point's chat is cleared.
      for (const key of pointsRemoved ? Object.keys(nodes) : []) {
        if (key.startsWith("sel:") && key.slice(4).split(",").some((id) => nodeIds.includes(id))) delete nodes[key];
      }
      next[mapId] = nodes;
    }
    return next;
  });
}
