// src/features/agent-builder/lib/memory-store.ts
/**
 * One user's memory files, under USER_DATA_DIR/<username>/agent-memory:
 *
 *   profile.md, dashboard.md, notes.md  shared by the agents that may use them
 *   skills/<skillId>/subject.md         what every agent in that skill should know
 *   agents/<agentId>/MEMORY.md          that agent's index
 *   agents/<agentId>/topics/<name>.md   detail, read on demand
 *   changes.json                        recent changes, used to show and undo them
 *   settings.json                       the user's switches per agent
 *
 * Every write goes through `changeFile`, under one lock per user. Server only.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { readJsonFileStrict, updateJsonFile, withFileLock, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import { dataLocationFromEnv } from "@/lib/data-dir";
import {
  contentProblem,
  DASHBOARD_FILE,
  field,
  findSameTopic,
  formatDashboard,
  INDEX_FILE,
  isMemoryPath,
  isSharedKey,
  MAX_OPEN_ITEMS,
  MAX_TOPIC_FILES,
  parseDashboard,
  type AbilityChoices,
  type DashboardItem,
  type DashboardStatus,
} from "./memory-text";

const SAFE_USERNAME = /^[A-Za-z0-9_.-]{1,64}$/;
const SAFE_AGENT_ID = /^[A-Za-z0-9_-]{1,64}$/;
const KEPT_CHANGES = 50;

export interface MemoryChange {
  id: string;
  at: string;
  /** The agent's name, or "You". */
  actor: string;
  /** Path under the user's memory folder. */
  file: string;
  before: string;
  after: string;
  /** Set when the file did not exist before, or was removed by this change. */
  created?: boolean;
  removed?: boolean;
}

function root(username: string): string {
  if (!SAFE_USERNAME.test(username) || username === "." || username === "..") throw new Error("Invalid username for memory.");
  return path.join(dataLocationFromEnv("USER_DATA_DIR", "user-data"), username, "agent-memory");
}

/** `memoryId` is an agent id, or "<agentId>@<skillId>" for that agent's memory in one skill. */
function agentDir(memoryId: string): string {
  const [agentId, subjectId, ...rest] = memoryId.split("@");
  if (!SAFE_AGENT_ID.test(agentId) || (subjectId !== undefined && !SAFE_AGENT_ID.test(subjectId)) || rest.length) throw new Error("Invalid agent.");
  return subjectId === undefined ? `agents/${agentId}` : `agents/${agentId}/skills/${subjectId}`;
}

/** True when a changed file is one of this memory folder's own, not another skill's. */
export function isAgentFile(key: string, memoryId: string): boolean {
  const folder = `${agentDir(memoryId)}/`;
  return key.startsWith(folder) && isMemoryPath(key.slice(folder.length));
}

/** The store path of a file. `path` is a shared file, or a memory path of `agentId`. */
export function fileKey(agentId: string | null, file: string): string {
  if (agentId === null) {
    if (!isSharedKey(file)) throw new Error("That file does not exist.");
    return file;
  }
  if (!isMemoryPath(file)) throw new Error("Use MEMORY.md or topics/<name>.md (lowercase letters, digits, - and _).");
  return `${agentDir(agentId)}/${file}`;
}

async function readText(file: string): Promise<string | null> {
  try {
    return await fs.readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

async function writeText(file: string, content: string): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${randomUUID()}.tmp`;
  try {
    await fs.writeFile(tmp, content, "utf8");
    await fs.rename(tmp, file);
  } catch (error) {
    await fs.unlink(tmp).catch(() => undefined);
    throw error;
  }
}

export async function readMemoryFile(username: string, key: string): Promise<string | null> {
  return readText(path.join(root(username), key));
}

const changesFile = (username: string) => path.join(root(username), "changes.json");

/**
 * The only way a file changes. `next` gets the current text (null when missing) and
 * returns the new text, or null to remove the file. Returns the change, or null
 * when nothing differs.
 */
export async function changeFile(
  username: string,
  key: string,
  actor: string,
  next: (current: string | null) => string | null | Promise<string | null>,
): Promise<MemoryChange | null> {
  const log = changesFile(username);
  return withFileLock(log, async () => {
    const target = path.join(root(username), key);
    const current = await readText(target);
    const after = await next(current);
    if (after === current) return null;
    if (after !== null) {
      // A file that is already too long may still be shortened.
      const problem = contentProblem(key, after);
      if (problem && after.length >= (current?.length ?? 0)) throw new Error(problem);
    }
    // Read the log first, so a damaged log stops the change before anything is written.
    const changes = await readJsonFileStrict<MemoryChange[]>(log, []);
    if (after === null) await fs.unlink(target).catch(() => undefined);
    else await writeText(target, after);
    const change: MemoryChange = {
      id: randomUUID(),
      at: new Date().toISOString(),
      actor,
      file: key,
      before: current ?? "",
      after: after ?? "",
      ...(current === null ? { created: true } : {}),
      ...(after === null ? { removed: true } : {}),
    };
    await writeJsonAtomic(log, [change, ...changes].slice(0, KEPT_CHANGES));
    return change;
  });
}

/** Newest first. */
export async function listChanges(username: string): Promise<MemoryChange[]> {
  return readJsonFileStrict<MemoryChange[]>(changesFile(username), []);
}

/** Puts a file back to how it was before a change, unless it has changed again since. */
export async function undoChange(username: string, changeId: string, actor = "You"): Promise<void> {
  const change = (await listChanges(username)).find((item) => item.id === changeId);
  if (!change) throw new Error("That change is too old to undo.");
  await changeFile(username, change.file, actor, (current) => {
    if ((current ?? "") !== change.after) throw new Error("The file changed again after this. Edit it instead.");
    return change.created ? null : change.before;
  });
}

/** MEMORY.md first, then the topic files. Only files that exist. */
export async function listAgentFiles(username: string, agentId: string): Promise<{ path: string; content: string }[]> {
  const folder = path.join(root(username), agentDir(agentId));
  const topics = await fs.readdir(path.join(folder, "topics")).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return [] as string[];
    throw error;
  });
  const paths = [INDEX_FILE, ...topics.map((name) => `topics/${name}`).filter(isMemoryPath).sort()];
  const files = await Promise.all(paths.map(async (file) => ({ path: file, content: await readText(path.join(folder, file)) })));
  return files.flatMap((file) => (file.content === null ? [] : [{ path: file.path, content: file.content }]));
}

export async function assertRoomForTopic(username: string, agentId: string, file: string): Promise<void> {
  if (file === INDEX_FILE) return;
  const files = await listAgentFiles(username, agentId);
  if (files.some((item) => item.path === file)) return;
  if (files.filter((item) => item.path !== INDEX_FILE).length >= MAX_TOPIC_FILES) {
    throw new Error(`An agent can have ${MAX_TOPIC_FILES} topic files.`);
  }
}

/**
 * Copies the old working memory into MEMORY.md the first time, when there is no
 * MEMORY.md yet. The old record is left as it is.
 */
export async function importOldMemory(username: string, agentId: string, load: () => Promise<string | null>): Promise<void> {
  const key = fileKey(agentId, INDEX_FILE);
  if ((await readMemoryFile(username, key)) !== null) return;
  const old = (await load())?.trim();
  // The empty template has headings and "- Label:" lines with nothing after them.
  if (!old || old.split("\n").every((line) => /^(#.*|-[^:]*:\s*)?$/.test(line.trim()))) return;
  await changeFile(username, key, "Earlier memory", (current) => current ?? `${old}\n`);
}

const settingsFile = (username: string) => path.join(root(username), "settings.json");
type Settings = Record<string, AbilityChoices>;

export async function readChoices(username: string): Promise<Settings> {
  return readJsonFileStrict<Settings>(settingsFile(username), {});
}

export async function saveChoice(username: string, agentId: string, choice: AbilityChoices): Promise<void> {
  agentDir(agentId);
  await updateJsonFile<Settings>(settingsFile(username), {}, (all) => ({ ...all, [agentId]: { ...all[agentId], ...choice } }));
}

export async function listDashboard(username: string): Promise<DashboardItem[]> {
  return parseDashboard((await readMemoryFile(username, DASHBOARD_FILE)) ?? "");
}

export async function postDashboard(
  username: string,
  actor: string,
  input: { title: string; note?: string },
): Promise<{ item: DashboardItem; added: boolean; change: MemoryChange | null }> {
  const title = field(input.title);
  if (!title) throw new Error("Give the topic a name.");
  let item: DashboardItem | undefined;
  let added = false;
  const change = await changeFile(username, DASHBOARD_FILE, actor, (current) => {
    const items = parseDashboard(current ?? "");
    const same = findSameTopic(items, title);
    if (same) {
      item = same;
      return current;
    }
    if (items.filter((entry) => entry.status === "open").length >= MAX_OPEN_ITEMS) {
      throw new Error(`The dashboard has ${MAX_OPEN_ITEMS} open items. Finish or dismiss some first.`);
    }
    item = { id: `d${randomUUID().slice(0, 6)}`, title, from: field(actor, 60), date: new Date().toISOString().slice(0, 10), note: field(input.note ?? "", 300), outcome: "", status: "open" };
    added = true;
    return formatDashboard([...items, item]);
  });
  return { item: item!, added, change };
}

export async function setDashboardStatus(
  username: string,
  actor: string,
  id: string,
  status: DashboardStatus,
  outcome = "",
): Promise<{ item: DashboardItem; change: MemoryChange | null }> {
  let item: DashboardItem | undefined;
  const change = await changeFile(username, DASHBOARD_FILE, actor, (current) => {
    const items = parseDashboard(current ?? "");
    const found = items.find((entry) => entry.id === id);
    if (!found) throw new Error("No dashboard item has that id.");
    item = { ...found, status, outcome: status === "open" ? "" : field(outcome, 300) };
    // Moved to the end, so the newest closed items are the ones kept.
    return formatDashboard([...items.filter((entry) => entry.id !== id), item]);
  });
  return { item: item!, change };
}
