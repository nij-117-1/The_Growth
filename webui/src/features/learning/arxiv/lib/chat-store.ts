// src/features/learning/arxiv/lib/chat-store.ts
/**
 * Server-only storage for paper chats. One file per user, master subject and paper, under
 * DATA_DIR/arxiv-chat/<hash of owner>/. The owner is always the signed-in user.
 */
import "server-only";
import { createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { subjectStorageKey } from "@/features/master-subject/lib/storage-key";
import { dataPath } from "@/lib/data-dir";
import { withFileLock, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import { PaperChatSchema, type ChatMessage, type PaperChat } from "../types";

const MAX_STORED_MESSAGES = 200;

function ownerDir(owner: string): string {
  return dataPath("arxiv-chat", createHash("sha256").update(owner).digest("hex").slice(0, 24));
}

function chatFile(owner: string, paperId: string, scope: MasterSubjectScope): string {
  // The oldest subject keeps the plain name, so chats saved before this stay with it.
  return path.join(ownerDir(owner), `${subjectStorageKey(paperId.replace(/[^a-z0-9.\-]/gi, "_"), scope)}.json`);
}

export async function loadChat(owner: string, paperId: string, scope: MasterSubjectScope): Promise<PaperChat | null> {
  try {
    const raw = JSON.parse(await fs.readFile(chatFile(owner, paperId, scope), "utf8")) as unknown;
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
  scope: MasterSubjectScope,
): Promise<PaperChat> {
  const file = chatFile(owner, paperId, scope);
  await fs.mkdir(ownerDir(owner), { recursive: true });
  return withFileLock(file, async () => {
    const existing = await loadChat(owner, paperId, scope);
    const timestamp = new Date().toISOString();
    const chat: PaperChat = {
      owner,
      masterSubjectId: scope.activeId ?? undefined,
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

/** Every saved chat for one user, across master subjects. The caller filters by scope. */
export async function listChats(owner: string): Promise<PaperChat[]> {
  const dir = ownerDir(owner);
  let names: string[];
  try {
    names = await fs.readdir(dir);
  } catch {
    return [];
  }
  const chats = await Promise.all(
    names
      .filter((name) => name.endsWith(".json"))
      .map(async (name) => {
        try {
          const raw = JSON.parse(await fs.readFile(path.join(dir, name), "utf8")) as unknown;
          const parsed = PaperChatSchema.safeParse(raw);
          return parsed.success && parsed.data.owner === owner ? parsed.data : null;
        } catch {
          return null;
        }
      }),
  );
  return chats.filter((chat): chat is PaperChat => chat !== null);
}

export async function clearChat(owner: string, paperId: string, scope: MasterSubjectScope): Promise<void> {
  const file = chatFile(owner, paperId, scope);
  await withFileLock(file, async () => {
    await fs.unlink(file).catch(() => undefined);
  });
}

