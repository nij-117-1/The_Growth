// src/features/practice/simulator/lib/simulator-store.ts
/**
 * File-backed storage for a learner's own simulators. One JSON file under DATA_DIR, scoped by owner
 * and master subject. Each read-modify-write runs under the file lock (safe across processes) and is
 * written atomically. A damaged or unreadable file throws and is never overwritten. Items that fail
 * validation (or are not custom) are kept in the file unchanged. Built-in simulators are not stored here.
 */
import "server-only";
import { UserFacingError } from "@/lib/action-result";
import { dataPath } from "@/lib/data-dir";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { SimulatorSchema, type Simulator } from "../types";
import { capPerOwner, documentItems, type StoreDocument } from "./store-core";
import { loadStoreDocument, updateStoreDocument } from "./store-file";

const DB_PATH = dataPath("practice-simulators.json");
const KEY = "simulators";

/**
 * Most custom simulators kept for each owner. When an owner goes over, that owner's least recently
 * updated simulators are dropped. Simulators of other owners are never evicted.
 */
export const MAX_SIMULATORS = 300;

function parseSimulator(raw: unknown): Simulator | null {
  const check = SimulatorSchema.safeParse(raw);
  return check.success && check.data.source === "custom" ? check.data : null;
}

function capSimulators(doc: StoreDocument<Simulator>, keepId: string): StoreDocument<Simulator> {
  return capPerOwner(doc, {
    cap: MAX_SIMULATORS,
    ownerOf: (item) => item.owner,
    updatedAtOf: (item) => item.updatedAt,
    idOf: (item) => item.id,
    keepId,
  });
}

function inScope(item: Simulator, owner: string, scope: MasterSubjectScope): boolean {
  return item.owner === owner && inMasterSubjectScope(item, scope);
}

/** The owner's custom simulators under the active subject, newest first. */
export async function listCustomSimulators(owner: string, scope: MasterSubjectScope): Promise<Simulator[]> {
  const doc = await loadStoreDocument(DB_PATH, KEY, parseSimulator);
  return documentItems(doc)
    .filter((item) => inScope(item, owner, scope))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** One custom simulator in scope, or null. */
export async function getCustomSimulator(owner: string, scope: MasterSubjectScope, id: string): Promise<Simulator | null> {
  const doc = await loadStoreDocument(DB_PATH, KEY, parseSimulator);
  return documentItems(doc).find((item) => item.id === id && inScope(item, owner, scope)) ?? null;
}

/** Adds or replaces one simulator. Only the owner's simulator in scope can be replaced. */
export function saveCustomSimulator(item: Simulator, owner: string, scope: MasterSubjectScope): Promise<Simulator> {
  return updateStoreDocument(DB_PATH, KEY, parseSimulator, (doc) => {
    const entries = [...doc.entries];
    const index = entries.findIndex((entry) => entry.value?.id === item.id);
    if (index >= 0) {
      const existing = entries[index].value;
      if (!existing || !inScope(existing, owner, scope)) {
        throw new UserFacingError("This simulator was not found.");
      }
      entries[index] = { raw: item, value: item };
    } else {
      entries.push({ raw: item, value: item });
    }
    return { doc: capSimulators({ ...doc, entries }, item.id), result: item };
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
  return updateStoreDocument(DB_PATH, KEY, parseSimulator, (doc) => {
    const target = documentItems(doc).find((item) => item.id === id);
    if (!target || !inScope(target, owner, scope)) return { doc, result: null };
    const updated: Simulator = { ...target, active, updatedAt: now };
    return {
      doc: {
        ...doc,
        entries: doc.entries.map((entry) =>
          entry.value?.id === id ? { raw: updated, value: updated } : entry,
        ),
      },
      result: updated,
    };
  });
}

export function deleteCustomSimulator(owner: string, scope: MasterSubjectScope, id: string): Promise<boolean> {
  return updateStoreDocument(DB_PATH, KEY, parseSimulator, (doc) => {
    const target = documentItems(doc).find((item) => item.id === id);
    if (!target || !inScope(target, owner, scope)) return { doc, result: false };
    return {
      doc: { ...doc, entries: doc.entries.filter((entry) => entry.value?.id !== id) },
      result: true,
    };
  });
}
