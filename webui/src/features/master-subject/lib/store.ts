// src/features/master-subject/lib/store.ts
/**
 * Per-user storage for master subjects and the active one. Server-only.
 * Lives in the user-data store as the "master-subjects" namespace.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";

export interface StoredMasterSubject {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface MasterSubjectFile {
  subjects: StoredMasterSubject[];
  activeId: string | null;
}

const NAMESPACE = "master-subjects";

function emptyFile(): MasterSubjectFile {
  return { subjects: [], activeId: null };
}

/** Tolerates a missing or partly written file. Subjects are kept oldest first. */
function normalizeFile(value: unknown): MasterSubjectFile {
  const record = (value ?? {}) as Partial<MasterSubjectFile>;
  const subjects = Array.isArray(record.subjects)
    ? record.subjects.filter(
        (s): s is StoredMasterSubject =>
          typeof s?.id === "string" && typeof s?.name === "string" && typeof s?.createdAt === "string",
      )
    : [];
  subjects.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const activeId = typeof record.activeId === "string" && subjects.some((s) => s.id === record.activeId) ? record.activeId : null;
  return { subjects, activeId };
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
