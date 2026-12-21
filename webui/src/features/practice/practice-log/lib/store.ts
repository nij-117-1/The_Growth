// src/features/practice/practice-log/lib/store.ts
/** Per-user storage for practice sessions, tagged with the master subject. Server-only. */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { PracticeSession } from "../types";
import { normalizeSession, normalizeSessions, sortNewestFirst } from "./sessions";

const NAMESPACE = "practice-log";

/** Saved sessions of the active master subject, newest first. */
export async function readSessions(username: string, scope: MasterSubjectScope): Promise<PracticeSession[]> {
  const stored = await readUserData<unknown>(username, NAMESPACE, []);
  return sortNewestFirst(normalizeSessions(stored).filter((s) => inMasterSubjectScope(s, scope)));
}

/**
 * Locked read-modify-write of the active subject's sessions. `change` gets this subject's
 * sessions and returns the next list for it. Sessions under other subjects are kept exactly as
 * stored. New sessions are tagged with the active subject.
 */
export async function updateSessions(
  username: string,
  scope: MasterSubjectScope,
  change: (current: PracticeSession[]) => PracticeSession[],
): Promise<void> {
  const activeId = scope.activeId;
  if (!activeId) throw new Error("Choose a master subject first from the Learning page.");
  await updateUserData<unknown[]>(username, NAMESPACE, [], (stored) => {
    const list = Array.isArray(stored) ? stored : [];
    const parsed = list.map((raw) => ({ raw, session: normalizeSession(raw) }));
    const outside = parsed.filter((p) => !p.session || !inMasterSubjectScope(p.session, scope)).map((p) => p.raw);
    const outsideIds = new Set(parsed.filter((p) => p.session && !inMasterSubjectScope(p.session, scope)).map((p) => p.session!.id));
    const inside = parsed.flatMap((p) => (p.session && inMasterSubjectScope(p.session, scope) ? [p.session] : []));
    const next = change(inside)
      .filter((s) => !outsideIds.has(s.id))
      .map((s) => ({ ...s, masterSubjectId: s.masterSubjectId ?? activeId }));
    return [...outside, ...next];
  });
}
