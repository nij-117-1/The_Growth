// src/features/agent-builder/lib/chat-threads.ts
/**
 * Conversation threads for the chat page. Each thread is a Mastra thread owned
 * by one user (resourceId) and tagged with the agent it belongs to (metadata).
 * A branch is a thread copied from another one up to a user message, which is
 * then edited or resent. Only the server touches these; the browser sees ChatThread.
 */
import { randomUUID } from "node:crypto";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import type { SessionPlace } from "@/features/sessions/lib/session-place";
import { PLACE_KEY, readPlace } from "./chat-place";
import { memoryResourceId } from "./agent-store";
import { copyCanvas, deleteCanvas } from "./canvas-store";
import { CANVAS_KEY } from "./canvas-text";
import { DIAGRAM_KEY } from "./diagram";
import { coachSubjectId } from "./coach-id";
import { CONCEPTS_KEY, readConcepts, readSettings, SETTINGS_KEY, withConcepts, type KeyConcept } from "./chat-extras";
import { COMPRESSION_KEY, readCompression, type Compression } from "./compression";
import { QUIZ_ANSWERS_KEY, readQuizAnswers, withAnswer } from "./workspace";
import { getThreadMemory } from "./mastra-runtime";
import { isThreadInSkill } from "./skill-scope";

export const DEFAULT_THREAD_TITLE = "New conversation";
const TITLE_MAX_CHARS = 60;

export interface ChatThread {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  /** The conversation this one was branched from. Absent for a conversation that is not a branch. */
  parentThreadId?: string;
  /** The first conversation in this branch family. Equals `id` for a conversation that is not a branch. */
  rootThreadId: string;
  /** Which user message this branch changes: its 0-based position among the user messages. */
  forkOrdinal?: number;
  /** The skill and subskill it was started for, from a skill page. */
  place?: SessionPlace;
}

/** Builds a conversation title from the first user message. */
export function deriveThreadTitle(message: string): string {
  const text = message.trim().replace(/\s+/g, " ");
  const chars = Array.from(text);
  if (chars.length > TITLE_MAX_CHARS) {
    return `${chars.slice(0, TITLE_MAX_CHARS - 1).join("").trimEnd()}…`;
  }
  return text;
}

type StoredThread = {
  id: string;
  title?: string | null;
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, unknown> | null;
};

function toChatThread(thread: StoredThread): ChatThread {
  const meta = thread.metadata ?? {};
  const parentThreadId = typeof meta.parentThreadId === "string" ? meta.parentThreadId : undefined;
  const rootThreadId = typeof meta.rootThreadId === "string" ? meta.rootThreadId : thread.id;
  const forkOrdinal = typeof meta.forkOrdinal === "number" ? meta.forkOrdinal : undefined;
  return {
    id: thread.id,
    title: thread.title || DEFAULT_THREAD_TITLE,
    createdAt: new Date(thread.createdAt).toISOString(),
    updatedAt: new Date(thread.updatedAt).toISOString(),
    parentThreadId,
    rootThreadId,
    forkOrdinal,
    place: readPlace(meta),
  };
}

/** The active skill's conversations, or every skill's with `allSkills`. */
export async function listOwnedThreads(agentId: string, username: string, { allSkills = false } = {}): Promise<ChatThread[]> {
  const { threads } = await getThreadMemory().listThreads({
    filter: { resourceId: memoryResourceId(agentId, username) },
    perPage: false,
  });
  const scope = allSkills ? null : await getMasterSubjectScope(username);
  return threads
    .filter((thread) => thread.metadata?.agentId === agentId)
    // A conversation started from a skill page does not depend on the selected skill.
    .filter((thread) => !scope || readPlace(thread.metadata) || isThreadInSkill(agentId, thread.metadata?.masterSubjectId, scope))
    .map((thread) => toChatThread(thread as StoredThread))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** `place` must already be checked to be this user's own. */
export async function createOwnedThread(agentId: string, username: string, place?: SessionPlace | null): Promise<ChatThread> {
  const threadId = randomUUID();
  const subjectId = coachSubjectId(agentId) || place ? null : (await getMasterSubjectScope(username)).activeId;
  const thread = await getThreadMemory().createThread({
    threadId,
    resourceId: memoryResourceId(agentId, username),
    title: DEFAULT_THREAD_TITLE,
    metadata: { agentId, rootThreadId: threadId, ...(subjectId ? { masterSubjectId: subjectId } : {}), ...(place ? { [PLACE_KEY]: place } : {}) },
  });
  return toChatThread(thread as StoredThread);
}

/** Returns the thread only when it exists, belongs to this user, and is tagged with this agent. */
export async function findOwnedThread(agentId: string, threadId: string, username: string) {
  const thread = await getThreadMemory().getThreadById({ threadId, resourceId: memoryResourceId(agentId, username) });
  if (!thread || thread.metadata?.agentId !== agentId) return null;
  return thread;
}

const metadataQueue = new Map<string, Promise<unknown>>();

/**
 * Changes a conversation's title or metadata. Writes to one thread run one at a
 * time and start from what is stored, so they don't undo each other.
 */
function writeThread(threadId: string, change: (metadata: Record<string, unknown>, title: string) => { title?: string; metadata?: Record<string, unknown> }) {
  const next = (metadataQueue.get(threadId) ?? Promise.resolve())
    .catch(() => undefined)
    .then(async () => {
      const thread = await getThreadMemory().getThreadById({ threadId });
      if (!thread) throw new Error("This conversation no longer exists.");
      const current = thread.metadata ?? {};
      const title = thread.title || DEFAULT_THREAD_TITLE;
      const changed = change(current, title);
      return getThreadMemory().updateThread({
        id: threadId,
        title: changed.title ?? title,
        metadata: { ...current, ...changed.metadata },
      });
    });
  metadataQueue.set(threadId, next);
  void next.finally(() => metadataQueue.get(threadId) === next && metadataQueue.delete(threadId)).catch(() => undefined);
  return next;
}

/** Renames a conversation the user owns. Keeps its branch metadata. */
export async function renameOwnedThread(agentId: string, threadId: string, username: string, title: string) {
  if (!(await findOwnedThread(agentId, threadId, username))) throw new Error("This conversation no longer exists.");
  const updated = await writeThread(threadId, () => ({ title }));
  return toChatThread(updated as StoredThread);
}

export async function deleteOwnedThread(agentId: string, threadId: string, resourceId: string) {
  const thread = await findOwnedThread(agentId, threadId, resourceId);
  if (!thread) return false;
  await getThreadMemory().deleteThread(threadId);
  // The third argument is the username.
  await deleteCanvas(resourceId, threadId);
  return true;
}

/** Saves or clears (null) a conversation's compression. The caller has checked ownership. */
export async function saveCompression(thread: { id: string }, compression: Compression | null) {
  await writeThread(thread.id, () => ({ metadata: { [COMPRESSION_KEY]: compression } }));
}

/** Saves a conversation's per-chat settings. The caller has checked ownership. */
export async function saveThreadSettings(threadId: string, settings: Record<string, string>) {
  await writeThread(threadId, () => ({ metadata: { [SETTINGS_KEY]: settings } }));
}

/** Saves the user's canvas switch for a conversation. The caller has checked ownership. */
export async function saveThreadCanvas(threadId: string, enabled: boolean) {
  await writeThread(threadId, () => ({ metadata: { [CANVAS_KEY]: enabled } }));
}

/** Saves the user's diagram switch for a conversation. The caller has checked ownership. */
export async function saveThreadDiagram(threadId: string, enabled: boolean) {
  await writeThread(threadId, () => ({ metadata: { [DIAGRAM_KEY]: enabled } }));
}

/** Saves the key concepts of one reply. The caller has checked ownership. */
export async function saveThreadQuizAnswer(threadId: string, key: string, question: number, choice: number) {
  await writeThread(threadId, (metadata) => ({
    metadata: { [QUIZ_ANSWERS_KEY]: withAnswer(readQuizAnswers(metadata), key, question, choice) },
  }));
}

export async function saveThreadConcepts(threadId: string, key: string, concepts: KeyConcept[]) {
  await writeThread(threadId, (metadata) => ({
    metadata: { [CONCEPTS_KEY]: withConcepts(readConcepts(metadata), key, concepts) },
  }));
}

/**
 * Creates a branch of a conversation that starts just before its `userOrdinal`-th
 * user message (0-based). The messages before that point are copied; the caller
 * then sends the edited or regenerated message into the new branch.
 */
export async function branchOwnedThread(
  agentId: string,
  sourceThreadId: string,
  username: string,
  userOrdinal: number,
): Promise<ChatThread> {
  const source = await findOwnedThread(agentId, sourceThreadId, username);
  if (!source) throw new Error("This conversation no longer exists.");

  const resourceId = memoryResourceId(agentId, username);
  const memory = getThreadMemory();
  const { messages } = await memory.recall({ threadId: sourceThreadId, resourceId, perPage: false });

  let seenUserMessages = 0;
  let cutIndex = -1;
  for (let index = 0; index < messages.length; index += 1) {
    if (messages[index].role !== "user") continue;
    if (seenUserMessages === userOrdinal) {
      cutIndex = index;
      break;
    }
    seenUserMessages += 1;
  }
  if (cutIndex === -1) throw new Error("That message no longer exists in this conversation.");

  const prefixIds = messages.slice(0, cutIndex).map((message) => message.id);
  // The branch keeps the summary only if everything it covers comes before the branch point.
  const compression = readCompression(source.metadata);
  const keepCompression = compression && new Date(compression.upTo) < new Date(messages[cutIndex].createdAt);
  const newId = randomUUID();
  const metadata = {
    agentId,
    rootThreadId: typeof source.metadata?.rootThreadId === "string" ? source.metadata.rootThreadId : sourceThreadId,
    parentThreadId: sourceThreadId,
    forkOrdinal: userOrdinal,
    // A branch stays in its source's subject.
    ...(source.metadata?.masterSubjectId ? { masterSubjectId: source.metadata.masterSubjectId } : {}),
    ...(readPlace(source.metadata) ? { [PLACE_KEY]: readPlace(source.metadata) } : {}),
    [SETTINGS_KEY]: readSettings(source.metadata),
    ...(typeof source.metadata?.[CANVAS_KEY] === "boolean" ? { [CANVAS_KEY]: source.metadata[CANVAS_KEY] } : {}),
    ...(typeof source.metadata?.[DIAGRAM_KEY] === "boolean" ? { [DIAGRAM_KEY]: source.metadata[DIAGRAM_KEY] } : {}),
    [CONCEPTS_KEY]: readConcepts(source.metadata),
    [QUIZ_ANSWERS_KEY]: readQuizAnswers(source.metadata),
    // Always set, so a copy of the source metadata cannot carry a summary past the branch point.
    [COMPRESSION_KEY]: keepCompression ? compression : null,
  };
  const title = source.title || DEFAULT_THREAD_TITLE;

  await copyCanvas(username, sourceThreadId, newId, new Date(messages[cutIndex].createdAt));

  // An empty id list would copy the whole thread, so a branch at the first message starts empty.
  if (prefixIds.length === 0) {
    const created = await memory.createThread({ threadId: newId, resourceId, title, metadata });
    return toChatThread(created as StoredThread);
  }

  const { thread } = await memory.cloneThread({
    sourceThreadId,
    newThreadId: newId,
    resourceId,
    title,
    metadata,
    options: { messageFilter: { messageIds: prefixIds } },
  });
  return toChatThread(thread as StoredThread);
}
