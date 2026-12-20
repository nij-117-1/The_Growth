// src/features/practice/simulator/lib/simulator-store.ts
/**
 * File-backed storage for a learner's own simulators. One JSON file under DATA_DIR, scoped by owner
 * and master subject. Writes go through one queue and a temp file that is renamed into place.
 * Built-in simulators are not stored here.
 */
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { dataPath } from "@/lib/data-dir";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { SimulatorSchema, type Simulator } from "../types";

const DB_PATH = dataPath("practice-simulators.json");

/** Most custom simulators kept per install. */
export const MAX_SIMULATORS = 300;

let writeQueue: Promise<unknown> = Promise.resolve();

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => undefined);
  return run;
}

async function readAll(): Promise<Simulator[]> {
  try {
    const data = await fs.readFile(DB_PATH, "utf8");
    if (!data.trim()) return [];
    const parsed = JSON.parse(data) as { simulators?: unknown };
    if (!Array.isArray(parsed.simulators)) return [];
    const kept: Simulator[] = [];
    for (const item of parsed.simulators) {
      const check = SimulatorSchema.safeParse(item);
      if (check.success && check.data.source === "custom") kept.push(check.data);
    }
    return kept;
  } catch {
    return [];
  }
}

async function writeAll(simulators: Simulator[]): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  const tmp = `${DB_PATH}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify({ simulators }, null, 2), "utf8");
  await fs.rename(tmp, DB_PATH);
}

function inScope(item: Simulator, owner: string, scope: MasterSubjectScope): boolean {
  return item.owner === owner && inMasterSubjectScope(item, scope);
}

/** The owner's custom simulators under the active subject, newest first. */
export async function listCustomSimulators(owner: string, scope: MasterSubjectScope): Promise<Simulator[]> {
  const all = await readAll();
  return all.filter((item) => inScope(item, owner, scope)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** One custom simulator in scope, or null. */
export async function getCustomSimulator(owner: string, scope: MasterSubjectScope, id: string): Promise<Simulator | null> {
  const all = await readAll();
  return all.find((item) => item.id === id && inScope(item, owner, scope)) ?? null;
}

/** Adds or replaces one simulator. Only the owner's simulator in scope can be replaced. */
export function saveCustomSimulator(item: Simulator, owner: string, scope: MasterSubjectScope): Promise<Simulator> {
  return serialize(async () => {
    const all = await readAll();
    const index = all.findIndex((existing) => existing.id === item.id);
    if (index >= 0 && !inScope(all[index], owner, scope)) throw new Error("Simulator not found");
    if (index >= 0) all[index] = item;
    else all.push(item);
    const kept = all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, MAX_SIMULATORS);
    await writeAll(kept);
    return item;
  });
}

/** Turns a simulator on or off. Inactive simulators are hidden from the start list but keep their sessions. */
export function setCustomSimulatorActive(
  owner: string,
  scope: MasterSubjectScope,
  id: string,
  active: boolean,
  now: string,
): Promise<Simulator | null> {
  return serialize(async () => {
    const all = await readAll();
    const target = all.find((item) => item.id === id);
    if (!target || !inScope(target, owner, scope)) return null;
    const updated: Simulator = { ...target, active, updatedAt: now };
    await writeAll(all.map((item) => (item.id === id ? updated : item)));
    return updated;
  });
}

export function deleteCustomSimulator(owner: string, scope: MasterSubjectScope, id: string): Promise<boolean> {
  return serialize(async () => {
    const all = await readAll();
    const target = all.find((item) => item.id === id);
    if (!target || !inScope(target, owner, scope)) return false;
    await writeAll(all.filter((item) => item.id !== id));
    return true;
  });
}
