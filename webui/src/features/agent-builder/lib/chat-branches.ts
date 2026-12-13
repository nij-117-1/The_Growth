// src/features/agent-builder/lib/chat-branches.ts
/**
 * Pure helpers for branches and history grouping. They run in the browser, so they
 * import only types from the server-side thread module.
 */
import type { ChatThread } from "./chat-threads";

export interface VersionSet {
  /** Conversations that hold a different version of the same user message, oldest first. */
  members: ChatThread[];
  /** Position of the active conversation in `members`. */
  index: number;
}

/**
 * Versions of the user message at `ordinal` (0-based position among user messages),
 * as seen from the active conversation. A branch shows versions only for the message
 * it changed. The original conversation shows versions for every message that was branched.
 * Returns null when there is nothing to switch between.
 */
export function versionSetAt(active: ChatThread, threads: ChatThread[], ordinal: number): VersionSet | null {
  const isOriginal = !active.parentThreadId;
  if (!isOriginal && active.forkOrdinal !== ordinal) return null;

  const root = active.rootThreadId;
  const members = threads
    .filter((thread) => thread.rootThreadId === root && (thread.id === root || thread.forkOrdinal === ordinal))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  // The original conversation is a member even when the list hasn't loaded it yet.
  if (!members.some((thread) => thread.id === active.id)) members.push(active);
  if (members.length < 2) return null;

  return { members, index: members.findIndex((thread) => thread.id === active.id) };
}

/** 0-based position of each user message among the user messages, indexed by message position. */
export function userOrdinalOf<T extends { role: string }>(messages: T[], messageIndex: number): number {
  let ordinal = 0;
  for (let index = 0; index < messageIndex; index += 1) {
    if (messages[index].role === "user") ordinal += 1;
  }
  return ordinal;
}

export type HistoryGroup = { label: string; threads: ChatThread[] };

/** Groups threads by how recently they changed: Today, Yesterday, Previous 7 days, Previous 30 days, Older. */
export function groupThreadsByDate(threads: ChatThread[], now: Date = new Date()): HistoryGroup[] {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const day = 24 * 60 * 60 * 1000;
  const buckets: HistoryGroup[] = [
    { label: "Today", threads: [] },
    { label: "Yesterday", threads: [] },
    { label: "Previous 7 days", threads: [] },
    { label: "Previous 30 days", threads: [] },
    { label: "Older", threads: [] },
  ];
  const sorted = [...threads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  for (const thread of sorted) {
    const time = new Date(thread.updatedAt).getTime();
    const bucket =
      time >= startOfToday ? 0 : time >= startOfToday - day ? 1 : time >= startOfToday - 7 * day ? 2 : time >= startOfToday - 30 * day ? 3 : 4;
    buckets[bucket].threads.push(thread);
  }
  return buckets.filter((bucket) => bucket.threads.length > 0);
}
