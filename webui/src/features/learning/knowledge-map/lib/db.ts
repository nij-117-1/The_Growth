// src/features/learning/knowledge-map/lib/db.ts
/**
 * Per-user storage for knowledge maps. Server-only. One file per user in the "knowledge-maps"
 * namespace. Maps are not tied to the master subject: each map carries its own subject.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { KnowledgeMapSchema, MAX_MAPS, type KnowledgeMap } from "../types";

const NAMESPACE = "knowledge-maps";

interface MapFile {
  maps: KnowledgeMap[];
}

function normalize(value: unknown): MapFile {
  const record = (value ?? {}) as Partial<MapFile>;
  const maps: KnowledgeMap[] = [];
  for (const item of Array.isArray(record.maps) ? record.maps : []) {
    const parsed = KnowledgeMapSchema.safeParse(item);
    if (parsed.success) maps.push(parsed.data);
  }
  return { maps };
}

async function readFile(username: string): Promise<MapFile> {
  return normalize(await readUserData<unknown>(username, NAMESPACE, { maps: [] }));
}

async function updateFile(username: string, change: (file: MapFile) => void | Promise<void>): Promise<MapFile> {
  const next = await updateUserData<unknown>(username, NAMESPACE, { maps: [] }, async (current) => {
    const file = normalize(current);
    await change(file);
    return file;
  });
  return normalize(next);
}

export async function listMaps(username: string): Promise<KnowledgeMap[]> {
  const file = await readFile(username);
  return [...file.maps].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getMap(username: string, id: string): Promise<KnowledgeMap | null> {
  const file = await readFile(username);
  return file.maps.find((map) => map.id === id) ?? null;
}

export async function createMap(username: string, subject: string): Promise<KnowledgeMap> {
  const now = new Date().toISOString();
  const map: KnowledgeMap = {
    id: randomUUID(),
    owner: username,
    subject,
    root: { id: randomUUID(), title: subject, notes: "", subtopics: [] },
    createdAt: now,
    updatedAt: now,
  };
  await updateFile(username, (file) => {
    if (file.maps.length >= MAX_MAPS) throw new Error(`You can keep up to ${MAX_MAPS} knowledge maps. Delete one to make room.`);
    file.maps.unshift(map);
  });
  return map;
}

/** Replaces a map the user owns. Returns null when it does not exist for this user. */
export async function saveMap(username: string, next: KnowledgeMap): Promise<KnowledgeMap | null> {
  let saved: KnowledgeMap | null = null;
  await updateFile(username, (file) => {
    const index = file.maps.findIndex((map) => map.id === next.id);
    if (index === -1) return;
    file.maps[index] = { ...next, owner: username, createdAt: file.maps[index].createdAt };
    saved = file.maps[index];
  });
  return saved;
}

export async function deleteMap(username: string, id: string): Promise<void> {
  await updateFile(username, (file) => {
    file.maps = file.maps.filter((map) => map.id !== id);
  });
}
