// src/features/practice/simulator/lib/store.ts
/**
 * File-backed storage for simulator runs. One JSON file under DATA_DIR, scoped by owner and
 * master subject. Writes go through one queue and a temp file that is renamed into place, the same
 * pattern as the saved-projects store. This does not protect against two server processes writing
 * at once.
 */
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { dataPath } from "@/lib/data-dir";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { SimRunSchema, type SimRun } from "../types";

const DB_PATH = dataPath("practice-simulator.json");

/** Most runs kept per install. The least recently updated are dropped first. */
export const MAX_RUNS = 200;

let writeQueue: Promise<unknown> = Promise.resolve();

function serialize<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => undefined);
  return run;
}

async function readAll(): Promise<SimRun[]> {
  try {
    const data = await fs.readFile(DB_PATH, "utf8");
    if (!data.trim()) return [];
    const parsed = JSON.parse(data) as { runs?: unknown };
    if (!Array.isArray(parsed.runs)) return [];
    const runs: SimRun[] = [];
    for (const item of parsed.runs) {
      const check = SimRunSchema.safeParse(item);
      if (check.success) runs.push(check.data);
    }
    return runs;
  } catch {
    return [];
  }
}

async function writeAll(runs: SimRun[]): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  const tmp = `${DB_PATH}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify({ runs }, null, 2), "utf8");
  await fs.rename(tmp, DB_PATH);
}

function inScope(run: SimRun, owner: string, scope: MasterSubjectScope): boolean {
  return run.owner === owner && inMasterSubjectScope(run, scope);
}

/** Runs for the owner under the active master subject, most recently updated first. */
export async function listRuns(owner: string, scope: MasterSubjectScope): Promise<SimRun[]> {
  const all = await readAll();
  return all
    .filter((run) => inScope(run, owner, scope))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getRun(owner: string, scope: MasterSubjectScope, id: string): Promise<SimRun | null> {
  const all = await readAll();
  return all.find((run) => run.id === id && inScope(run, owner, scope)) ?? null;
}

/** Adds or replaces one run. Only the owner's run in scope can be replaced. */
export function saveRun(run: SimRun, owner: string, scope: MasterSubjectScope): Promise<SimRun> {
  return serialize(async () => {
    const all = await readAll();
    const index = all.findIndex((item) => item.id === run.id);
    if (index >= 0 && !inScope(all[index], owner, scope)) throw new Error("Run not found");
    if (index >= 0) all[index] = run;
    else all.push(run);
    const kept = all
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, MAX_RUNS);
    await writeAll(kept);
    return run;
  });
}

export function deleteRun(owner: string, scope: MasterSubjectScope, id: string): Promise<boolean> {
  return serialize(async () => {
    const all = await readAll();
    const target = all.find((run) => run.id === id);
    if (!target || !inScope(target, owner, scope)) return false;
    await writeAll(all.filter((run) => run.id !== id));
    return true;
  });
}
