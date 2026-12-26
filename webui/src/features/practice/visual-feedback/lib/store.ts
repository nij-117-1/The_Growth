// src/features/practice/visual-feedback/lib/store.ts
/** Per-user storage of saved critiques (text and optional tiny thumbnail). Server-only. */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { MAX_ENTRIES, type VisualFeedbackEntry } from "../types";
import { normalizeEntries, normalizeEntry } from "./normalize";
import { newestFirst } from "./stats";

const NAMESPACE = "visual-feedback";

/** Saved critiques for the active master subject, newest first. */
export async function readEntries(username: string, scope: MasterSubjectScope): Promise<VisualFeedbackEntry[]> {
  const stored = normalizeEntries(await readUserData<unknown>(username, NAMESPACE, []));
  return newestFirst(stored.filter((entry) => inMasterSubjectScope(entry, scope)));
}

/**
 * Adds a critique under the lock. Keeps at most MAX_ENTRIES per master subject, dropping the oldest of
 * that subject only, so saving in one skill never removes another skill's critiques.
 */
export async function addEntry(username: string, scope: MasterSubjectScope, entry: VisualFeedbackEntry): Promise<void> {
  if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page.");
  const tagged = { ...entry, masterSubjectId: scope.activeId };
  await updateUserData<unknown[]>(username, NAMESPACE, [], (stored) => {
    const list = Array.isArray(stored) ? stored : [];
    const all = newestFirst([...normalizeEntries(list), tagged]);
    const kept = new Set(all.filter((item) => inMasterSubjectScope(item, scope)).slice(0, MAX_ENTRIES).map((item) => item.id));
    return all.filter((item) => !inMasterSubjectScope(item, scope) || kept.has(item.id));
  });
}

/** Deletes one critique of the active subject. Other subjects' records are never touched. */
export async function removeEntry(username: string, scope: MasterSubjectScope, id: string): Promise<void> {
  await updateUserData<unknown[]>(username, NAMESPACE, [], (stored) => {
    const list = Array.isArray(stored) ? stored : [];
    return list.filter((raw) => {
      const entry = normalizeEntry(raw);
      return !(entry && entry.id === id && inMasterSubjectScope(entry, scope));
    });
  });
}
