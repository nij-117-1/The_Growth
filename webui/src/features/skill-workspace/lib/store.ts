/** Skill dashboards on disk, one file per user. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeBoards, type BoardSettings } from "./board";
import { normalizeWorkspaces, setItems, type Workspaces } from "./items";

const NAMESPACE = "skill-workspaces";

export async function readWorkspaces(username: string): Promise<Workspaces> {
  return normalizeWorkspaces(await readUserData<unknown>(username, NAMESPACE, {}));
}

export async function saveWorkspaceItem(username: string, subjectId: string, key: string, on: boolean): Promise<void> {
  await saveWorkspaceItems(username, subjectId, [key], on);
}

/** Adds or removes several items in one locked write. */
export async function saveWorkspaceItems(username: string, subjectId: string, keys: string[], on: boolean): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, {}, (stored) => {
    const all = normalizeWorkspaces(stored);
    return { ...all, [subjectId]: setItems(all[subjectId] ?? [], keys, on) };
  });
}

const BOARDS = "skill-boards";

export async function readBoards(username: string): Promise<Record<string, BoardSettings>> {
  return normalizeBoards(await readUserData<unknown>(username, BOARDS, {}));
}

export async function updateBoard(username: string, subjectId: string, apply: (current: BoardSettings) => BoardSettings): Promise<void> {
  await updateUserData<unknown>(username, BOARDS, {}, (stored) => {
    const all = normalizeBoards(stored);
    return { ...all, [subjectId]: apply(all[subjectId] ?? { hidden: [] }) };
  });
}
