/** Per-user story storage. Every write is a locked read-modify-write. */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { StoryThread } from "../types";

const NAMESPACE = "story-sayer";
interface File {
  threads: StoryThread[];
}
const EMPTY: File = { threads: [] };

export async function listThreads(owner: string, scope: MasterSubjectScope): Promise<StoryThread[]> {
  const { threads } = await readUserData<File>(owner, NAMESPACE, EMPTY);
  return threads.filter((t) => inMasterSubjectScope(t, scope)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getThread(owner: string, scope: MasterSubjectScope, id: string): Promise<StoryThread | null> {
  return (await listThreads(owner, scope)).find((t) => t.id === id) ?? null;
}

export async function insertThread(owner: string, thread: StoryThread, limit: number): Promise<void> {
  await updateUserData<File>(owner, NAMESPACE, EMPTY, ({ threads }) => {
    if (threads.length >= limit) throw new Error(`You have ${limit} stories. Delete one to start another.`);
    return { threads: [...threads, thread] };
  });
}

/** Applies `change` to the stored thread under the lock. Returning null from `change` deletes it. */
export async function changeThread(
  owner: string,
  scope: MasterSubjectScope,
  id: string,
  change: (current: StoryThread) => StoryThread | null,
): Promise<StoryThread | null> {
  let saved: StoryThread | null = null;
  await updateUserData<File>(owner, NAMESPACE, EMPTY, ({ threads }) => {
    const current = threads.find((t) => t.id === id && inMasterSubjectScope(t, scope));
    if (!current) throw new Error("That story no longer exists.");
    saved = change(current);
    return { threads: threads.flatMap((t) => (t !== current ? [t] : saved ? [saved] : [])) };
  });
  return saved;
}
