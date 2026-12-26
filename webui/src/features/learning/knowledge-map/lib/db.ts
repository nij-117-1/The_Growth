// src/features/learning/knowledge-map/lib/db.ts
/**
 * Per-user storage for knowledge maps. Server-only. One file per user in the "knowledge-maps"
 * namespace. A map belongs to the master subject active when it was created, and is listed and read
 * only under that subject. (`subject` is the map's own title.)
 *
 * Saves are checked against the map's version inside the file lock, so two saves from two tabs
 * cannot both win. The loser gets the latest saved map back and nothing is written.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { KnowledgeMapSchema, MAX_MAPS, type KnowledgeMap, type KnowledgeNode, type MapSource } from "../types";
import { newNode } from "./node-ops";

const NAMESPACE = "knowledge-maps";

interface MapFile {
  maps: KnowledgeMap[];
}

/** Outcome of a save. Missing means the map is not one this user owns. */
export type SaveMapOutcome =
  | { status: "saved"; map: KnowledgeMap }
  | { status: "conflict"; latest: KnowledgeMap }
  | { status: "missing" };

/** Thrown inside the locked update so nothing is written. */
class VersionConflict extends Error {
  constructor(readonly latest: KnowledgeMap) {
    super("The map changed since it was loaded.");
    this.name = "VersionConflict";
  }
}

function rawItems(value: unknown): unknown[] {
  const record = (value ?? {}) as { maps?: unknown };
  return Array.isArray(record.maps) ? record.maps : [];
}

function normalize(value: unknown): MapFile {
  const maps: KnowledgeMap[] = [];
  for (const item of rawItems(value)) {
    const parsed = KnowledgeMapSchema.safeParse(item);
    if (parsed.success) maps.push(parsed.data);
  }
  return { maps };
}

async function readFile(username: string): Promise<MapFile> {
  return normalize(await readUserData<unknown>(username, NAMESPACE, { maps: [] }));
}

/**
 * Read-modify-write. Items that fail the current schema are kept as they are, so a write never
 * deletes a map this build cannot read. They stay hidden until the schema can read them again.
 */
async function updateFile(username: string, change: (file: MapFile) => void | Promise<void>): Promise<MapFile> {
  let written: MapFile = { maps: [] };
  await updateUserData<unknown>(username, NAMESPACE, { maps: [] }, async (current) => {
    const file = normalize(current);
    const unreadable = rawItems(current).filter((item) => !KnowledgeMapSchema.safeParse(item).success);
    await change(file);
    written = file;
    return { maps: [...file.maps, ...unreadable] };
  });
  return written;
}

export async function listMaps(username: string): Promise<KnowledgeMap[]> {
  const [file, scope] = await Promise.all([readFile(username), getMasterSubjectScope(username)]);
  return file.maps.filter((map) => inMasterSubjectScope(map, scope)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getMap(username: string, id: string): Promise<KnowledgeMap | null> {
  return (await listMaps(username)).find((map) => map.id === id) ?? null;
}

/** Starts a map with one origin node, or with an imported branch as its starting tree. */
export async function createMap(
  username: string,
  subject: string,
  imported?: { root: KnowledgeNode; source: MapSource },
): Promise<KnowledgeMap> {
  const scope = await getMasterSubjectScope(username);
  if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page.");
  const now = new Date().toISOString();
  const map: KnowledgeMap = {
    id: randomUUID(),
    owner: username,
    masterSubjectId: scope.activeId,
    subject,
    root: imported ? { ...imported.root, title: subject } : newNode(subject),
    ...(imported ? { source: imported.source } : {}),
    groups: [],
    guide: "",
    createdAt: now,
    updatedAt: now,
    version: 0,
  };
  await updateFile(username, (file) => {
    if (file.maps.filter((item) => inMasterSubjectScope(item, scope)).length >= MAX_MAPS) throw new Error(`You can keep up to ${MAX_MAPS} knowledge maps. Delete one to make room.`);
    file.maps.unshift(map);
  });
  return map;
}

/**
 * Replaces a map the user owns, if it is still at `expectedVersion`. On success the stored version
 * goes up by one. On a mismatch nothing is written and the latest saved map is returned.
 */
export async function saveMap(username: string, next: KnowledgeMap, expectedVersion: number): Promise<SaveMapOutcome> {
  let outcome: SaveMapOutcome = { status: "missing" };
  const scope = await getMasterSubjectScope(username);
  try {
    await updateFile(username, (file) => {
      const index = file.maps.findIndex((map) => map.id === next.id && inMasterSubjectScope(map, scope));
      if (index === -1) return;
      const stored = file.maps[index];
      if (stored.version !== expectedVersion) throw new VersionConflict(stored);
      const saved: KnowledgeMap = {
        ...next,
        owner: username,
        // Fixed at creation, whatever the client sends.
        masterSubjectId: stored.masterSubjectId,
        createdAt: stored.createdAt,
        guide: stored.guide,
        version: stored.version + 1,
      };
      file.maps[index] = saved;
      outcome = { status: "saved", map: saved };
    });
  } catch (error) {
    if (error instanceof VersionConflict) return { status: "conflict", latest: error.latest };
    throw error;
  }
  return outcome;
}

export async function deleteMap(username: string, id: string): Promise<void> {
  const scope = await getMasterSubjectScope(username);
  await updateFile(username, (file) => {
    file.maps = file.maps.filter((map) => !(map.id === id && inMasterSubjectScope(map, scope)));
  });
}

/** Stores the AI guide. The version is left alone, so an open editor can still save. */
export async function setMapGuide(username: string, id: string, guide: string): Promise<void> {
  const scope = await getMasterSubjectScope(username);
  await updateFile(username, (file) => {
    file.maps = file.maps.map((map) => (map.id === id && inMasterSubjectScope(map, scope) ? { ...map, guide } : map));
  });
}
