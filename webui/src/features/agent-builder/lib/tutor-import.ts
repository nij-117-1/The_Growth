// src/features/agent-builder/lib/tutor-import.ts
/**
 * Turns a user's old Tutor Chat sessions into Tutor agent conversations, once.
 * The old files are only read, never changed or removed. Server only.
 */
import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { dataPath } from "@/lib/data-dir";
import { memoryResourceId } from "./agent-store";
import { CONCEPTS_KEY, replyKey, SETTINGS_KEY, withConcepts, type KeyConcept } from "./chat-extras";
import { getThreadMemory } from "./mastra-runtime";
import { readTutorSession, tutorThreadId, type TutorSession } from "./tutor-sessions";

const AGENT_ID = "builtin-explainer";
const NAMESPACE = "agent-builder.tutor-import";

const running = new Map<string, Promise<void>>();

async function sessionsOf(username: string): Promise<TutorSession[]> {
  const folder = dataPath("tutor");
  let names: string[];
  try {
    names = await fs.readdir(folder);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  const found: TutorSession[] = [];
  for (const name of names.filter((entry) => entry.endsWith(".json"))) {
    try {
      const session = readTutorSession(JSON.parse(await fs.readFile(path.join(folder, name), "utf8")));
      if (session?.owner === username) found.push(session);
    } catch (error) {
      console.warn(`Skipped an unreadable tutor session: ${name}`, error);
    }
  }
  return found;
}

async function importSession(session: TutorSession) {
  const memory = getThreadMemory();
  const threadId = tutorThreadId(session.id);
  const resourceId = memoryResourceId(AGENT_ID, session.owner);
  if (await memory.getThreadById({ threadId })) return;

  let concepts: Record<string, KeyConcept[]> = {};
  for (const message of session.messages) {
    if (message.concepts.length) concepts = withConcepts(concepts, replyKey(message.text.trim()), message.concepts);
  }

  // The old files kept no time per message: spread them in order between the session's two dates.
  const start = Date.parse(session.createdAt);
  const gap = Math.max(1, Math.floor((Date.parse(session.updatedAt) - start) / Math.max(1, session.messages.length)));
  const messages = session.messages.map((message, index) => ({
    id: `${threadId}-${index}`,
    role: message.role,
    threadId,
    resourceId,
    createdAt: new Date(start + index * gap),
    content: { format: 2 as const, parts: [{ type: "text" as const, text: message.text }] },
  }));

  // Messages first: a thread that exists is taken as fully imported.
  await memory.saveThread({
    thread: {
      id: `${threadId}`,
      resourceId,
      title: session.title.slice(0, 80),
      createdAt: new Date(session.createdAt),
      updatedAt: new Date(session.updatedAt),
      metadata: {
        agentId: AGENT_ID,
        rootThreadId: threadId,
        [SETTINGS_KEY]: { topic: session.topic.slice(0, 300), background: session.background.slice(0, 2000) },
        [CONCEPTS_KEY]: concepts,
      },
    },
  });
  try {
    if (messages.length) await memory.saveMessages({ messages });
  } catch (error) {
    await memory.deleteThread(threadId);
    throw error;
  }
}

async function run(username: string) {
  const state = await readUserData<{ done?: boolean }>(username, NAMESPACE, {});
  if (state.done) return;
  for (const session of await sessionsOf(username)) await importSession(session);
  // Only after every session is in, so a failure is tried again. Deleted chats then stay deleted.
  await updateUserData<{ done?: boolean }>(username, NAMESPACE, {}, () => ({ done: true }));
}

/** Never throws: a failed import must not stop the chat page. It is tried again next time. */
export function importTutorSessions(username: string): Promise<void> {
  let task = running.get(username);
  if (!task) {
    task = run(username)
      .catch((error) => console.error("Could not import tutor chats", error))
      .finally(() => running.delete(username));
    running.set(username, task);
  }
  return task;
}
