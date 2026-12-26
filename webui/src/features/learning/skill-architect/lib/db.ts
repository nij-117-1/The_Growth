// src/features/learning/skill-architect/lib/db.ts
/**
 * File-backed storage for generated skill trees, scoped by owner username.
 * Trees belong to the master subject active when they were saved. Listing and reading show
 * only the active subject's trees.
 * Each tree lives in its own file under DATA_DIR/skill-architect/<id>.json so
 * concurrent users never contend for a single shared file. Missing/corrupt
 * files degrade gracefully to empty results.
 *
 * Every read-modify-write goes through updateTree, which runs under the file lock
 * (updateJsonFile). Loading a tree also fills in skill ids for older trees.
 */
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import { dataPath } from "@/lib/data-dir";
import { promises as fs } from "fs";
import path from "path";
import { updateJsonFile, withFileLock, writeJsonAtomic } from "@/features/user-data/lib/json-file";
import {
  SkillArchitectTreeSchema,
  type SkillArchitectTree,
} from "../types";
import { normalizeTree } from "./skill-ids";

const DATA_DIR = dataPath("skill-architect");

/** Tree ids are UUIDs. Anything else is refused so an id cannot point outside DATA_DIR. */
const TREE_ID_PATTERN = /^[A-Za-z0-9-]{1,100}$/;

function treeFile(id: string): string {
  if (!TREE_ID_PATTERN.test(id)) throw new Error("Skill tree not found.");
  return path.join(DATA_DIR, `${id}.json`);
}

/** Parses and validates stored JSON. Returns null when it does not match the schema. */
function parseStoredTree(raw: unknown): SkillArchitectTree | null {
  const parsed = SkillArchitectTreeSchema.safeParse(raw);
  return parsed.success ? normalizeTree(parsed.data) : null;
}

async function readTreeFile(id: string): Promise<SkillArchitectTree | null> {
  try {
    const data = await fs.readFile(treeFile(id), "utf8");
    return parseStoredTree(JSON.parse(data) as unknown);
  } catch {
    return null;
  }
}

/** Atomic write under the per-file lock (temp file, fsync, rename). */
async function writeTreeFile(tree: SkillArchitectTree): Promise<void> {
  const file = treeFile(tree.id);
  await withFileLock(file, () => writeJsonAtomic(file, tree));
}

export async function listTreeFiles(owner: string): Promise<SkillArchitectTree[]> {
  let names: string[];
  try {
    names = await fs.readdir(DATA_DIR);
  } catch {
    return [];
  }

  const scope = await getMasterSubjectScope(owner);
  const trees: SkillArchitectTree[] = [];
  for (const name of names) {
    if (!name.endsWith(".json")) continue;
    const id = name.replace(/\.json$/, "");
    if (!TREE_ID_PATTERN.test(id)) continue;
    const tree = await readTreeFile(id);
    if (tree && tree.owner === owner && inMasterSubjectScope(tree, scope)) trees.push(tree);
  }
  return trees.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function getTree(id: string, owner: string): Promise<SkillArchitectTree | null> {
  const tree = await readTreeFile(id);
  if (!tree || tree.owner !== owner) return null;
  return inMasterSubjectScope(tree, await getMasterSubjectScope(owner)) ? tree : null;
}

/**
 * Read, change, and write one tree under the file lock. `updater` gets the current
 * tree (ids filled in) and returns the next one. Nothing is written if it throws.
 * The owner must match, and a missing or unreadable file throws rather than being
 * overwritten.
 */
export async function updateTree(
  id: string,
  owner: string,
  updater: (current: SkillArchitectTree) => SkillArchitectTree | Promise<SkillArchitectTree>,
): Promise<SkillArchitectTree> {
  const scope = await getMasterSubjectScope(owner);
  const saved = await updateJsonFile<unknown>(treeFile(id), null, async (raw) => {
    const current = parseStoredTree(raw);
    if (!current || current.owner !== owner || !inMasterSubjectScope(current, scope)) {
      throw new Error("Skill tree not found.");
    }
    const next = parseStoredTree(await updater(current));
    if (!next) throw new Error("The skill tree could not be saved because the new data is invalid.");
    return next;
  });
  const tree = parseStoredTree(saved);
  if (!tree) throw new Error("Skill tree not found.");
  return tree;
}

/** Saves a new tree under the active master subject. */
export async function saveTree(tree: SkillArchitectTree): Promise<SkillArchitectTree> {
  const { activeId } = await getMasterSubjectScope(tree.owner);
  const next = activeId ? { ...tree, masterSubjectId: tree.masterSubjectId ?? activeId } : tree;
  await writeTreeFile(next);
  return next;
}

export async function deleteTreeFile(id: string, owner: string): Promise<boolean> {
  const file = treeFile(id);
  const scope = await getMasterSubjectScope(owner);
  return withFileLock(file, async () => {
    const tree = await readTreeFile(id);
    if (!tree || tree.owner !== owner || !inMasterSubjectScope(tree, scope)) return false;
    try {
      await fs.unlink(file);
      return true;
    } catch {
      return false;
    }
  });
}
