// src/features/practice/simulator/lib/store.ts
/**
 * File-backed storage for simulator runs. One JSON file under DATA_DIR, scoped by owner and master
 * subject. Each read-modify-write runs under the file lock (safe across processes) and is written
 * atomically. A damaged or unreadable file throws and is never overwritten. Items that fail
 * validation are kept in the file unchanged.
 */
import "server-only";
import { UserFacingError } from "@/lib/action-result";
import { dataPath } from "@/lib/data-dir";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { SimRunSchema, type SimRun } from "../types";
import { capPerOwner, documentItems, type StoreDocument } from "./store-core";
import { loadStoreDocument, updateStoreDocument } from "./store-file";

const DB_PATH = dataPath("practice-simulator.json");
const KEY = "runs";

/**
 * Most runs kept for each owner. When an owner goes over, that owner's least recently updated runs
 * are dropped. Runs of other owners are never evicted.
 */
export const MAX_RUNS = 200;

function parseRun(raw: unknown): SimRun | null {
  const check = SimRunSchema.safeParse(raw);
  return check.success ? check.data : null;
}

function capRuns(doc: StoreDocument<SimRun>, keepId: string): StoreDocument<SimRun> {
  return capPerOwner(doc, {
    cap: MAX_RUNS,
    ownerOf: (run) => run.owner,
    updatedAtOf: (run) => run.updatedAt,
    idOf: (run) => run.id,
    keepId,
  });
}

function inScope(run: SimRun, owner: string, scope: MasterSubjectScope): boolean {
  return run.owner === owner && inMasterSubjectScope(run, scope);
}

/** Runs for the owner under the active master subject, most recently updated first. */
export async function listRuns(owner: string, scope: MasterSubjectScope): Promise<SimRun[]> {
  const doc = await loadStoreDocument(DB_PATH, KEY, parseRun);
  return documentItems(doc)
    .filter((run) => inScope(run, owner, scope))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getRun(owner: string, scope: MasterSubjectScope, id: string): Promise<SimRun | null> {
  const doc = await loadStoreDocument(DB_PATH, KEY, parseRun);
  return documentItems(doc).find((run) => run.id === id && inScope(run, owner, scope)) ?? null;
}

/** Adds or replaces one run. Only the owner's run in scope can be replaced. */
export function saveRun(run: SimRun, owner: string, scope: MasterSubjectScope): Promise<SimRun> {
  return updateStoreDocument(DB_PATH, KEY, parseRun, (doc) => {
    const entries = [...doc.entries];
    const index = entries.findIndex((entry) => entry.value?.id === run.id);
    if (index >= 0) {
      const existing = entries[index].value;
      if (!existing || !inScope(existing, owner, scope)) {
        throw new UserFacingError("This run was not found.");
      }
      entries[index] = { raw: run, value: run };
    } else {
      entries.push({ raw: run, value: run });
    }
    return { doc: capRuns({ ...doc, entries }, run.id), result: run };
  });
}

export function deleteRun(owner: string, scope: MasterSubjectScope, id: string): Promise<boolean> {
  return updateStoreDocument(DB_PATH, KEY, parseRun, (doc) => {
    const target = documentItems(doc).find((run) => run.id === id);
    if (!target || !inScope(target, owner, scope)) return { doc, result: false };
    return {
      doc: { ...doc, entries: doc.entries.filter((entry) => entry.value?.id !== id) },
      result: true,
    };
  });
}
