// src/features/sessions/lib/session-repo.ts
/**
 * Server-side session storage, one JSON file per user and tool:
 *   <USER_DATA_DIR>/<username>/sessions-<toolId>.json
 *
 * A session is a named workspace holding the key/value pairs the page's
 * persistence hooks write (form drafts, results, chat state). Because it lives
 * on the server it follows the signed-in account to any device.
 *
 * Sessions of learning tools belong to the master subject they were created under: only the
 * active subject's sessions are listed or opened. Writes by id stay allowed after a subject
 * switch, so a save that finishes late is not lost.
 *
 * Every read-modify-write runs under a per-file lock so two hooks saving at
 * the same moment cannot overwrite each other.
 */
import type { SessionPlace } from "./session-place";
import "server-only";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { DEFAULT_SESSION_NAME, deriveSessionName, isDefaultSessionName } from "./session-name";

export interface SessionMeta {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  /** Set on learning-tool sessions. Untagged sessions belong to the oldest subject. */
  masterSubjectId?: string;
  /** The skill and subskill this session is for. Absent or null means General. */
  place?: SessionPlace | null;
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
  const main = freshMeta(DEFAULT_SESSION_NAME, MAIN_SESSION_ID);
  return { sessions: [main], data: { [main.id]: {} } };
}

/** The subject that limits this tool's sessions. Null when the tool is not split by subject. */
async function scopeFor(username: string, toolId: string): Promise<MasterSubjectScope | null> {
  if (!toolId.startsWith("learning.")) return null;
  const scope = await getMasterSubjectScope(username);
  return scope.activeId ? scope : null;
}

function visible(sessions: SessionMeta[], scope: MasterSubjectScope | null): SessionMeta[] {
  return scope ? sessions.filter((meta) => inMasterSubjectScope(meta, scope)) : sessions;
}

function tagged(meta: SessionMeta, scope: MasterSubjectScope | null): SessionMeta {
  return scope?.activeId ? { ...meta, masterSubjectId: scope.activeId } : meta;
}

/** Gives an unnamed session the name of the user's first query, once there is one. */
function named(meta: SessionMeta, data: Record<string, string> | undefined): SessionMeta {
  if (!isDefaultSessionName(meta.name)) return meta;
  const name = deriveSessionName(data ?? {});
  return name ? { ...meta, name } : meta;
}

/** Newest first, with names filled in for sessions saved before naming existed. */
function listed(file: SessionFile, scope: MasterSubjectScope | null): SessionMeta[] {
  return byRecent(visible(file.sessions, scope).map((meta) => named(meta, file.data[meta.id])));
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
  return listed(file, await scopeFor(username, toolId)).map((meta) => ({ ...meta, data: file.data[meta.id] ?? {} }));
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
  const scope = await scopeFor(username, toolId);
  let file = await readUserData<SessionFile>(username, ns, emptyFile());
  const unsavedName = file.sessions.some((meta) => named(meta, file.data[meta.id]) !== meta);
  if (file.sessions.length === 0 || unsavedName || visible(file.sessions, scope).length === 0) {
    // Store the names, so a later edit of the form cannot change them.
    file = await mutate(username, toolId, (current) => {
      const next = { ...current, sessions: current.sessions.map((meta) => named(meta, current.data[meta.id])) };
      // A subject with no session of this tool yet gets a fresh one.
      if (visible(next.sessions, scope).length === 0) {
        const fresh = tagged(freshMeta(DEFAULT_SESSION_NAME), scope);
        next.sessions = [fresh, ...next.sessions];
        next.data = { ...next.data, [fresh.id]: {} };
      }
      return { file: next, result: next };
    });
  }
  const sessions = byRecent(visible(file.sessions, scope));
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
  return listed(file, await scopeFor(username, toolId));
}

export async function openSession(
  username: string,
  toolId: string,
  sessionId: string
): Promise<{ data: Record<string, string>; updatedAt: string; sessions: SessionMeta[] } | null> {
  assertSessionId(sessionId);
  const file = await readUserData<SessionFile>(username, namespace(toolId), emptyFile());
  const scope = await scopeFor(username, toolId);
  const meta = visible(file.sessions, scope).find((item) => item.id === sessionId);
  if (!meta) return null;
  return { data: file.data[sessionId] ?? {}, updatedAt: meta.updatedAt, sessions: listed(file, scope) };
}

export interface SaveResult {
  updatedAt: string;
  /** The session's name after the save; the first query names an unnamed session. */
  name: string;
}

/** Applies a patch (value = save, null = delete) to one session. */
export async function saveKeys(
  username: string,
  toolId: string,
  sessionId: string,
  patch: Record<string, string | null>
): Promise<SaveResult> {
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
    const next = { ...named(meta, nextData), updatedAt };
    return {
      file: {
        sessions: file.sessions.map((item) => (item.id === sessionId ? next : item)),
        data: { ...file.data, [sessionId]: nextData },
      },
      result: { updatedAt, name: next.name },
    };
  });
}

export async function createSession(username: string, toolId: string, name: string, place?: SessionPlace | null): Promise<SessionMeta> {
  const scope = await scopeFor(username, toolId);
  return mutate(username, toolId, (file) => {
    if (visible(file.sessions, scope).length >= MAX_SESSIONS_PER_TOOL) {
      throw new SessionError("Session limit reached. Delete an old session first.");
    }
    const meta = { ...tagged(freshMeta(name || DEFAULT_SESSION_NAME), scope), ...(place ? { place } : {}) };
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
  const scope = await scopeFor(username, toolId);
  return mutate(username, toolId, (file) => {
    const source = visible(file.sessions, scope).find((item) => item.id === sourceId);
    if (!source) throw new SessionError("Session not found.", true);
    if (visible(file.sessions, scope).length >= MAX_SESSIONS_PER_TOOL) {
      throw new SessionError("Session limit reached. Delete an old session first.");
    }
    const sourceName = named(source, file.data[sourceId]).name;
    // A copy keeps the place, so it keeps working on the same skill.
    const meta: SessionMeta = {
      ...tagged(freshMeta(isDefaultSessionName(sourceName) ? DEFAULT_SESSION_NAME : `${sourceName} (copy)`.slice(0, 60)), scope),
      ...(source.place ? { place: source.place } : {}),
    };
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
  const scope = await scopeFor(username, toolId);
  return mutate(username, toolId, (file) => {
    const sessions = file.sessions.filter((item) => item.id !== sessionId);
    const data = { ...file.data };
    delete data[sessionId];
    if (visible(sessions, scope).length === 0) {
      const fresh = tagged(freshMeta(DEFAULT_SESSION_NAME), scope);
      return { file: { sessions: [fresh, ...sessions], data: { ...data, [fresh.id]: {} } }, result: [fresh] };
    }
    return { file: { sessions, data }, result: listed({ sessions, data }, scope) };
  });
}

/** Changes which skill and subskill a session is for. The place must already be checked by the caller. */
export async function setSessionPlace(
  username: string,
  toolId: string,
  sessionId: string,
  place: SessionPlace | null
): Promise<SessionMeta> {
  assertSessionId(sessionId);
  const scope = await scopeFor(username, toolId);
  return mutate(username, toolId, (file) => {
    const meta = visible(file.sessions, scope).find((item) => item.id === sessionId);
    if (!meta) throw new SessionError("Session not found.", true);
    // The update time stays, so moving a session does not move it to the top of the list.
    const next: SessionMeta = { ...meta };
    if (place) next.place = place;
    else delete next.place;
    return {
      file: { ...file, sessions: file.sessions.map((item) => (item.id === sessionId ? next : item)) },
      result: next,
    };
  });
}

