// src/features/sessions/actions/sessions.ts
/**
 * Server Actions for per-account tool sessions. The owner is always the
 * authenticated user; the client never supplies a username.
 */
"use server";

import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { checkPlace } from "../lib/place-check";
import type { SessionPlace } from "../lib/session-place";
import {
  createSession,
  duplicateSession,
  setSessionPlace,
  listToolSessions,
  openSession,
  openTool,
  removeSession,
  renameSession,
  saveKeys,
  SessionError,
  type OpenResult,
  type SaveResult,
  type SessionMeta,
} from "../lib/session-repo";

const ToolId = z.string().regex(/^[A-Za-z0-9_.-]{1,50}$/);
const SessionId = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/);
const Name = z.string().trim().min(1).max(60);
const Patch = z.record(z.string().min(1).max(200), z.string().nullable());

/** Errors come back as values: production builds hide thrown messages. */
export type SessionResult<T> = { ok: true; data: T } | { ok: false; error: string; gone?: boolean };

async function attempt<T>(task: () => Promise<T>): Promise<SessionResult<T>> {
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    if (error instanceof SessionError) return { ok: false, error: error.message, gone: error.gone };
    throw error;
  }
}

async function owner(): Promise<string> {
  const identity = await validateIdentity();
  return identity.username;
}

export async function openToolSessionsAction(toolId: string, preferredId?: string): Promise<OpenResult> {
  return openTool(await owner(), ToolId.parse(toolId), preferredId ? SessionId.parse(preferredId) : undefined);
}

/** Read-only list of a tool's sessions, newest first. Creates nothing. */
export async function listToolSessionsAction(toolId: string): Promise<SessionMeta[]> {
  return listToolSessions(await owner(), ToolId.parse(toolId));
}

export async function openSessionAction(toolId: string, sessionId: string) {
  return openSession(await owner(), ToolId.parse(toolId), SessionId.parse(sessionId));
}

export async function saveSessionKeysAction(
  toolId: string,
  sessionId: string,
  patch: Record<string, string | null>
): Promise<SessionResult<SaveResult>> {
  const username = await owner();
  return attempt(() => saveKeys(username, ToolId.parse(toolId), SessionId.parse(sessionId), Patch.parse(patch)));
}

const PlaceSchema = z
  .object({ skillId: SessionId, subskillId: SessionId.nullable() })
  .nullable();

export async function createSessionAction(toolId: string, name: string, place?: SessionPlace | null): Promise<SessionResult<SessionMeta>> {
  const username = await owner();
  const checkedPlace = place === undefined ? null : PlaceSchema.parse(place);
  return attempt(async () => {
    const checked = await checkPlace(username, checkedPlace);
    return createSession(username, ToolId.parse(toolId), name ? Name.parse(name) : "", checked);
  });
}

/** Moves a session to another skill, subskill or General. Its saved work stays where it was made. */
export async function setSessionPlaceAction(toolId: string, sessionId: string, place: SessionPlace | null): Promise<SessionResult<SessionMeta>> {
  const username = await owner();
  const parsed = PlaceSchema.parse(place);
  return attempt(async () => {
    const checked = await checkPlace(username, parsed);
    return setSessionPlace(username, ToolId.parse(toolId), SessionId.parse(sessionId), checked);
  });
}

export async function duplicateSessionAction(toolId: string, sessionId: string) {
  const username = await owner();
  return attempt(() => duplicateSession(username, ToolId.parse(toolId), SessionId.parse(sessionId)));
}

export async function renameSessionAction(toolId: string, sessionId: string, name: string): Promise<void> {
  await renameSession(await owner(), ToolId.parse(toolId), SessionId.parse(sessionId), Name.parse(name));
}

export async function removeSessionAction(toolId: string, sessionId: string): Promise<SessionMeta[]> {
  return removeSession(await owner(), ToolId.parse(toolId), SessionId.parse(sessionId));
}
