// src/features/learning/memory-revision/lib/db.ts
/**
 * File-backed storage for saved memory sets, scoped by owner and master subject.
 * Same pattern as the roadmap and question-bank stores.
 */
import { dataPath } from "@/lib/data-dir";
import { promises as fs } from "fs";
import path from "path";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { MemorySet } from "../types";

const DB_PATH = dataPath("memory-sets.json");

async function readAll(): Promise<MemorySet[]> {
  try {
    await fs.access(DB_PATH);
    const data = await fs.readFile(DB_PATH, "utf8");
    if (!data || data.trim() === "") return [];
    const parsed = JSON.parse(data);
    if (parsed && Array.isArray(parsed.sets)) return parsed.sets as MemorySet[];
    return [];
  } catch {
    return [];
  }
}

async function writeAll(sets: MemorySet[]): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify({ sets }, null, 2), "utf8");
}

export async function listSets(owner: string, scope: MasterSubjectScope): Promise<MemorySet[]> {
  const all = await readAll();
  return all
    .filter((item) => item.owner === owner && inMasterSubjectScope(item, scope))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getSet(id: string, owner: string, scope: MasterSubjectScope): Promise<MemorySet | null> {
  const all = await readAll();
  return all.find((item) => item.id === id && item.owner === owner && inMasterSubjectScope(item, scope)) ?? null;
}

export async function insertSet(item: MemorySet): Promise<void> {
  const all = await readAll();
  all.push(item);
  await writeAll(all);
}

export async function saveSet(next: MemorySet, owner: string, scope: MasterSubjectScope): Promise<MemorySet | null> {
  const all = await readAll();
  const index = all.findIndex((item) => item.id === next.id && item.owner === owner && inMasterSubjectScope(item, scope));
  if (index === -1) return null;
  // The subject tag is fixed at creation. Keep the stored tag, whatever the client sends.
  all[index] = { ...next, owner, masterSubjectId: all[index].masterSubjectId };
  await writeAll(all);
  return all[index];
}

export async function deleteSet(id: string, owner: string, scope: MasterSubjectScope): Promise<boolean> {
  const all = await readAll();
  const filtered = all.filter((item) => !(item.id === id && item.owner === owner && inMasterSubjectScope(item, scope)));
  if (filtered.length === all.length) return false;
  await writeAll(filtered);
  return true;
}
