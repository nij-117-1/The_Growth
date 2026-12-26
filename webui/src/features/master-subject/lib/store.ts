// src/features/master-subject/lib/store.ts
/**
 * Per-user storage for master subjects and the active one. Server-only.
 * Lives in the user-data store as the "master-subjects" namespace.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { normalizeFile, type MasterSubjectFile } from "./normalize";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";

export type { MasterSubjectFile, StoredMasterSubject } from "./normalize";

const NAMESPACE = "master-subjects";

function emptyFile(): MasterSubjectFile {
  return { subjects: [], activeId: null, legacyId: null };
}

export async function readMasterSubjectFile(username: string): Promise<MasterSubjectFile> {
  return normalizeFile(await readUserData<unknown>(username, NAMESPACE, emptyFile()));
}

/** Read-modify-write for one user's subjects. The change runs on a normalized copy. */
export async function updateMasterSubjectFile(
  username: string,
  change: (file: MasterSubjectFile) => void,
): Promise<MasterSubjectFile> {
  const next = await updateUserData<unknown>(username, NAMESPACE, emptyFile(), (current) => {
    const file = normalizeFile(current);
    change(file);
    return normalizeFile(file);
  });
  return normalizeFile(next);
}

export function newMasterSubjectId(): string {
  return randomUUID();
}
