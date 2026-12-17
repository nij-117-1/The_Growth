// src/features/tools/live-transcription/lib/store.ts
/**
 * Per-user storage for Live Transcription sessions. Server-only.
 * One file per user in the "live-transcription" namespace, holding every session.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { SessionNotes, TranscriptSegment, TranscriptSession } from "../types";

const NAMESPACE = "live-transcription";
const MAX_SESSIONS = 200;

interface SessionFile {
  sessions: TranscriptSession[];
}

function normalizeFile(value: unknown): SessionFile {
  const record = (value ?? {}) as Partial<SessionFile>;
  const sessions = Array.isArray(record.sessions)
    ? record.sessions.filter(
        (s): s is TranscriptSession => typeof s?.id === "string" && typeof s?.createdAt === "string" && Array.isArray(s?.segments),
      )
    : [];
  return { sessions };
}

async function readFile(username: string): Promise<SessionFile> {
  return normalizeFile(await readUserData<unknown>(username, NAMESPACE, { sessions: [] }));
}

async function updateFile(username: string, change: (file: SessionFile) => void): Promise<SessionFile> {
  const next = await updateUserData<unknown>(username, NAMESPACE, { sessions: [] }, (current) => {
    const file = normalizeFile(current);
    change(file);
    return file;
  });
  return normalizeFile(next);
}

/** Newest first. */
export async function listSessions(username: string): Promise<TranscriptSession[]> {
  const file = await readFile(username);
  return [...file.sessions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getSession(username: string, id: string): Promise<TranscriptSession | null> {
  const file = await readFile(username);
  return file.sessions.find((s) => s.id === id) ?? null;
}

export async function createSession(username: string, title: string): Promise<TranscriptSession> {
  const now = new Date().toISOString();
  const session: TranscriptSession = { id: randomUUID(), title, createdAt: now, updatedAt: now, segments: [], notes: null };
  await updateFile(username, (file) => {
    file.sessions.unshift(session);
    file.sessions = file.sessions.slice(0, MAX_SESSIONS);
  });
  return session;
}

/** Returns the updated session, or null when it does not exist for this user. */
export async function mutateSession(
  username: string,
  id: string,
  change: (session: TranscriptSession) => void,
): Promise<TranscriptSession | null> {
  let updated: TranscriptSession | null = null;
  await updateFile(username, (file) => {
    const session = file.sessions.find((s) => s.id === id);
    if (!session) return;
    change(session);
    session.updatedAt = new Date().toISOString();
    updated = session;
  });
  return updated;
}

/**
 * Adds a segment in index order. A segment with an index that already exists is ignored, so a
 * retried upload cannot duplicate text.
 */
export async function appendSegment(
  username: string,
  sessionId: string,
  segment: TranscriptSegment,
): Promise<TranscriptSession | null> {
  return mutateSession(username, sessionId, (session) => {
    if (session.segments.some((s) => s.index === segment.index)) return;
    session.segments.push(segment);
    session.segments.sort((a, b) => a.index - b.index);
  });
}

export async function setNotes(username: string, sessionId: string, notes: SessionNotes): Promise<TranscriptSession | null> {
  return mutateSession(username, sessionId, (session) => {
    session.notes = notes;
  });
}

export async function deleteSession(username: string, id: string): Promise<void> {
  await updateFile(username, (file) => {
    file.sessions = file.sessions.filter((s) => s.id !== id);
  });
}
