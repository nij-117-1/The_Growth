// src/features/learning/memory-questions/lib/db.ts
/**
 * File-backed storage for memory questions, scoped by owner and master subject.
 * Same pattern as the roadmap store: one JSON file read, modified, and written
 * back, with graceful recovery when the file is missing or corrupt.
 */
import { dataPath } from "@/lib/data-dir";
import { promises as fs } from "fs";
import path from "path";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { MemoryQuestion } from "../types";

const DB_PATH = dataPath("memory-questions.json");

async function readAll(): Promise<MemoryQuestion[]> {
  try {
    await fs.access(DB_PATH);
    const data = await fs.readFile(DB_PATH, "utf8");
    if (!data || data.trim() === "") return [];
    const parsed = JSON.parse(data);
    if (parsed && Array.isArray(parsed.questions)) return parsed.questions as MemoryQuestion[];
    return [];
  } catch {
    return [];
  }
}

async function writeAll(questions: MemoryQuestion[]): Promise<void> {
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify({ questions }, null, 2), "utf8");
}

/** Questions for the owner under the active master subject, newest first. */
export async function listQuestions(owner: string, scope: MasterSubjectScope): Promise<MemoryQuestion[]> {
  const all = await readAll();
  return all
    .filter((item) => item.owner === owner && inMasterSubjectScope(item, scope))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getQuestion(id: string, owner: string, scope: MasterSubjectScope): Promise<MemoryQuestion | null> {
  const all = await readAll();
  return all.find((item) => item.id === id && item.owner === owner && inMasterSubjectScope(item, scope)) ?? null;
}

export async function appendQuestions(items: MemoryQuestion[]): Promise<void> {
  const all = await readAll();
  all.push(...items);
  await writeAll(all);
}

export async function saveQuestion(next: MemoryQuestion, owner: string, scope: MasterSubjectScope): Promise<MemoryQuestion | null> {
  const all = await readAll();
  const index = all.findIndex((item) => item.id === next.id && item.owner === owner && inMasterSubjectScope(item, scope));
  if (index === -1) return null;
  // The subject tag is fixed at creation. Keep the stored tag, whatever the client sends.
  all[index] = { ...next, owner, masterSubjectId: all[index].masterSubjectId };
  await writeAll(all);
  return all[index];
}

export async function deleteQuestion(id: string, owner: string, scope: MasterSubjectScope): Promise<boolean> {
  const all = await readAll();
  const filtered = all.filter((item) => !(item.id === id && item.owner === owner && inMasterSubjectScope(item, scope)));
  if (filtered.length === all.length) return false;
  await writeAll(filtered);
  return true;
}
