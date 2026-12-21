// src/features/learning/arxiv/lib/chat-store.ts
/**
 * Server-only storage for paper chats. One file per user and paper, under
 * DATA_DIR/arxiv-chat/<hash of owner>/. The owner is always the signed-in user.
 */
import "server-only";
import { createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { dataPath } from "@/lib/data-dir";
import { withFileLock, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import { PaperChatSchema, type ChatMessage, type PaperChat } from "../types";

const MAX_STORED_MESSAGES = 200;

function ownerDir(owner: string): string {
  return dataPath("arxiv-chat", createHash("sha256").update(owner).digest("hex").slice(0, 24));
}

function chatFile(owner: string, paperId: string): string {
  return path.join(ownerDir(owner), `${paperId.replace(/[^a-z0-9.\-]/gi, "_")}.json`);
}

export async function loadChat(owner: string, paperId: string): Promise<PaperChat | null> {
  try {
    const raw = JSON.parse(await fs.readFile(chatFile(owner, paperId), "utf8")) as unknown;
    const parsed = PaperChatSchema.safeParse(raw);
    return parsed.success && parsed.data.owner === owner ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Adds one question and its answer to the saved chat, creating the chat when needed. */
export async function appendTurn(
  owner: string,
  paperId: string,
  paperTitle: string,
  turn: [ChatMessage, ChatMessage],
): Promise<PaperChat> {
  const file = chatFile(owner, paperId);
  await fs.mkdir(ownerDir(owner), { recursive: true });
  return withFileLock(file, async () => {
    const existing = await loadChat(owner, paperId);
    const timestamp = new Date().toISOString();
    const chat: PaperChat = {
      owner,
      paper_id: paperId,
      paper_title: paperTitle,
      messages: [...(existing?.messages ?? []), ...turn].slice(-MAX_STORED_MESSAGES),
      createdAt: existing?.createdAt ?? timestamp,
      updatedAt: timestamp,
    };
    await writeJsonAtomic(file, chat);
    return chat;
  });
}

export async function clearChat(owner: string, paperId: string): Promise<void> {
  const file = chatFile(owner, paperId);
  await withFileLock(file, async () => {
    await fs.unlink(file).catch(() => undefined);
  });
}

