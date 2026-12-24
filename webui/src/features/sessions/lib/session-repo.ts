// src/features/sessions/lib/session-repo.ts
/**
 * Server-side session storage, one JSON file per user and tool:
 *   <USER_DATA_DIR>/<username>/sessions-<toolId>.json
 *
 * A session is a named workspace holding the key/value pairs the page's
 * persistence hooks write (form drafts, results, chat state). Because it lives
 * on the server it follows the signed-in account to any device.
 *
 * Every read-modify-write runs under a per-file lock so two hooks saving at
 * the same moment cannot overwrite each other.
 */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";

export interface SessionMeta {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

interface SessionFile {
  sessions: SessionMeta[];
  data: Record<string, Record<string, string>>;
}

export const MAIN_SESSION_ID = "main";
export const MAX_SESSIONS_PER_TOOL = 100;
const MAX_VALUE_BYTES = 2 * 1024 * 1024;
const MAX_SESSION_BYTES = 8 * 1024 * 1024;
const MAX_KEY_LENGTH = 200;

const TOOL_ID = /^[A-Za-z0-9_.-]{1,50}$/;
const SESSION_ID = /^[A-Za-z0-9_-]{1,40}$/;

/** A refusal the user should read. Actions return its message as a value. */
export class SessionError extends Error {
  constructor(
    message: string,
    /** The session no longer exists. */
    readonly gone = false
  ) {
    super(message);
  }
}

const locks = new Map<string, Promise<unknown>>();

async function withLock<T>(name: string, task: () => Promise<T>): Promise<T> {
  const previous = locks.get(name) ?? Promise.resolve();
  const run = previous.then(task, task);
  locks.set(name, run.catch(() => undefined));
  return run;
}

function namespace(toolId: string): string {
  if (!TOOL_ID.test(toolId)) throw new Error("Invalid tool id.");
  return `sessions-${toolId}`;
}

function assertSessionId(id: string): void {
  if (!SESSION_ID.test(id)) throw new Error("Invalid session id.");
}

function stamp(): string {
  return new Date().toISOString();
}

function freshMeta(name: string, id?: string): SessionMeta {
  const now = stamp();
  return {
    id: id ?? `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    name,
    createdAt: now,
    updatedAt: now,
  };
}

function emptyFile(): SessionFile {
  return { sessions: [], data: {} };
}

function byRecent(sessions: SessionMeta[]): SessionMeta[] {
  return [...sessions].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function withMain(file: SessionFile): SessionFile {
  if (file.sessions.length > 0) return file;
  const main = freshMeta("Session 1", MAIN_SESSION_ID);
  return { sessions: [main], data: { [main.id]: {} } };
}

async function mutate<T>(
  username: string,
  toolId: string,
  change: (file: SessionFile) => { file: SessionFile; result: T }
): Promise<T> {
  const ns = namespace(toolId);
  return withLock(`${username}/${ns}`, async () => {
    let result: T | undefined;
    await updateUserData<SessionFile>(username, ns, emptyFile(), (current) => {
      const out = change(withMain(current));
      result = out.result;
      return out.file;
    });
    return result as T;
  });
}

/** Every session of one tool with its stored data, newest first. Server-only, for cross-session summaries. */
export async function readAllSessionData(
  username: string,
  toolId: string
): Promise<Array<SessionMeta & { data: Record<string, string> }>> {
  const file = await readUserData<SessionFile>(username, namespace(toolId), emptyFile());
  return byRecent(file.sessions).map((meta) => ({ ...meta, data: file.data[meta.id] ?? {} }));
}

export interface OpenResult {
  sessions: SessionMeta[];
  activeId: string;
  data: Record<string, string>;
  updatedAt: string;
}

/** Lists a tool's sessions and returns the data of the one to open. */
export async function openTool(
  username: string,
  toolId: string,
  preferredId?: string
): Promise<OpenResult> {
  const ns = namespace(toolId);
  let file = await readUserData<SessionFile>(username, ns, emptyFile());
  if (file.sessions.length === 0) {
    file = await mutate(username, toolId, (current) => ({ file: current, result: current }));
  }
  const sessions = byRecent(file.sessions);
  const preferred = preferredId && sessions.find((item) => item.id === preferredId);
  const active = preferred || sessions[0];
  return {
    sessions,
    activeId: active.id,
    data: file.data[active.id] ?? {},
    updatedAt: active.updatedAt,
  };
}

/** Read-only: a tool's sessions, newest first. Unlike openTool, it never creates a session. */
export async function listToolSessions(username: string, toolId: string): Promise<SessionMeta[]> {
  const file = await readUserData<SessionFile>(username, namespace(toolId), emptyFile());
  return byRecent(file.sessions);
}

export async function openSession(
  username: string,
  toolId: string,
  sessionId: string
): Promise<{ data: Record<string, string>; updatedAt: string; sessions: SessionMeta[] } | null> {
  assertSessionId(sessionId);
  const file = await readUserData<SessionFile>(username, namespace(toolId), emptyFile());
  const meta = file.sessions.find((item) => item.id === sessionId);
  if (!meta) return null;
  return { data: file.data[sessionId] ?? {}, updatedAt: meta.updatedAt, sessions: byRecent(file.sessions) };
}

/** Applies a patch (value = save, null = delete) to one session. */
export async function saveKeys(
  username: string,
  toolId: string,
  sessionId: string,
  patch: Record<string, string | null>
): Promise<string> {
  assertSessionId(sessionId);
  for (const [key, value] of Object.entries(patch)) {
    if (key.length === 0 || key.length > MAX_KEY_LENGTH) throw new Error("Invalid storage key.");
    if (value !== null && Buffer.byteLength(value, "utf8") > MAX_VALUE_BYTES) {
      throw new SessionError("This item is too large to save to your session.");
    }
  }
  return mutate(username, toolId, (file) => {
    const meta = file.sessions.find((item) => item.id === sessionId);
    if (!meta) throw new SessionError("Session not found.", true);
    const nextData = { ...(file.data[sessionId] ?? {}) };
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) delete nextData[key];
      else nextData[key] = value;
    }
    const size = Object.values(nextData).reduce((sum, item) => sum + Buffer.byteLength(item, "utf8"), 0);
    if (size > MAX_SESSION_BYTES) throw new SessionError("This session is full. Start a new session or clear results.");
    const updatedAt = stamp();
    return {
      file: {
        sessions: file.sessions.map((item) => (item.id === sessionId ? { ...item, updatedAt } : item)),
        data: { ...file.data, [sessionId]: nextData },
      },
      result: updatedAt,
    };
  });
}

export async function createSession(username: string, toolId: string, name: string): Promise<SessionMeta> {
  return mutate(username, toolId, (file) => {
    if (file.sessions.length >= MAX_SESSIONS_PER_TOOL) {
      throw new SessionError("Session limit reached. Delete an old session first.");
    }
    const meta = freshMeta(name || `Session ${file.sessions.length + 1}`);
    return {
      file: { sessions: [meta, ...file.sessions], data: { ...file.data, [meta.id]: {} } },
      result: meta,
    };
  });
}

export async function duplicateSession(
  username: string,
  toolId: string,
  sourceId: string
): Promise<{ meta: SessionMeta; data: Record<string, string> }> {
  assertSessionId(sourceId);
  return mutate(username, toolId, (file) => {
    const source = file.sessions.find((item) => item.id === sourceId);
    if (!source) throw new SessionError("Session not found.", true);
    if (file.sessions.length >= MAX_SESSIONS_PER_TOOL) {
      throw new SessionError("Session limit reached. Delete an old session first.");
    }
    const meta = freshMeta(`${source.name} (copy)`.slice(0, 60));
    const data = { ...(file.data[sourceId] ?? {}) };
    return {
      file: { sessions: [meta, ...file.sessions], data: { ...file.data, [meta.id]: data } },
      result: { meta, data },
    };
  });
}

export async function renameSession(
  username: string,
  toolId: string,
  sessionId: string,
  name: string
): Promise<void> {
  assertSessionId(sessionId);
  await mutate(username, toolId, (file) => ({
    file: {
      ...file,
      sessions: file.sessions.map((item) => (item.id === sessionId ? { ...item, name } : item)),
    },
    result: undefined,
  }));
}

/** Deletes a session. Deleting the last one leaves a fresh empty session. */
export async function removeSession(
  username: string,
  toolId: string,
  sessionId: string
): Promise<SessionMeta[]> {
  assertSessionId(sessionId);
  return mutate(username, toolId, (file) => {
    const sessions = file.sessions.filter((item) => item.id !== sessionId);
    const data = { ...file.data };
    delete data[sessionId];
    if (sessions.length === 0) {
      const fresh = freshMeta("Session 1");
      return { file: { sessions: [fresh], data: { [fresh.id]: {} } }, result: [fresh] };
    }
    return { file: { sessions, data }, result: byRecent(sessions) };
  });
}
