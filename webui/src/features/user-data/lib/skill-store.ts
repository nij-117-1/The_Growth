/**
 * Reads and writes v3.2 data: skills, their subskills, and each app's file (docs/v3.2/data_storage.md).
 * Server-only. The username must always come from validateIdentity(), never from the client.
 *
 * Skill and subskill ids may come from the client: they are checked against the person's own
 * index.json before anything is written. A damaged file throws and is never overwritten.
 */
import "server-only";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import type { MasterSubjectKind } from "../../master-subject/types";
import { readJsonFileStrict, updateJsonFile } from "./json-file";
import { finalSubskillId, skillIndexSchema, type SkillIndex } from "./skill-index";
import { appFile, skillIndexFile, skillsRoot, subskillRoot, type DataPlace } from "./skill-paths";

const isMissing = (error: unknown) => (error as NodeJS.ErrnoException).code === "ENOENT";

/** Folder names, or none when the folder does not exist yet. */
async function foldersIn(folder: string): Promise<string[]> {
  try {
    return (await fs.readdir(folder, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
}

/** One skill, or null when the person has no such skill. */
export async function readSkill(username: string, skillId: string): Promise<SkillIndex | null> {
  const stored = await readJsonFileStrict<unknown>(skillIndexFile(username, skillId), null);
  return stored === null ? null : skillIndexSchema.parse(stored);
}

/** Every skill, oldest first, archived ones included. */
export async function listSkills(username: string): Promise<SkillIndex[]> {
  const found = await Promise.all((await foldersIn(skillsRoot(username))).map((skillId) => readSkill(username, skillId)));
  return found.filter((skill) => skill !== null).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function createSkill(username: string, input: { name: string; kind: MasterSubjectKind }): Promise<SkillIndex> {
  const now = new Date().toISOString();
  const skill = skillIndexSchema.parse({ ...input, version: 1, id: randomUUID(), createdAt: now, updatedAt: now });
  await updateJsonFile<unknown>(skillIndexFile(username, skill.id), null, () => skill);
  return skill;
}

/**
 * Changes one skill. The id cannot change, and a subskill that has saved work cannot be removed:
 * archive it or merge it instead.
 */
export async function updateSkill(username: string, skillId: string, change: (skill: SkillIndex) => SkillIndex): Promise<SkillIndex> {
  // Checked first, because taking the lock would create a folder for a skill that does not exist.
  if (!(await readSkill(username, skillId))) throw new Error("That skill does not exist.");
  const saved = await updateJsonFile<unknown>(skillIndexFile(username, skillId), null, async (stored) => {
    const before = skillIndexSchema.parse(stored);
    const after = skillIndexSchema.parse({ ...change(structuredClone(before)), updatedAt: new Date().toISOString() });
    if (after.id !== before.id) throw new Error("A skill's id cannot change.");
    const kept = new Set(after.subskills.map((item) => item.id));
    for (const { id, name } of before.subskills) {
      if (!kept.has(id) && (await hasFiles(subskillRoot(username, skillId, id)))) {
        throw new Error(`"${name}" has saved work. Archive it instead of deleting it.`);
      }
    }
    return after;
  });
  return saved as SkillIndex;
}

async function hasFiles(folder: string): Promise<boolean> {
  try {
    return (await fs.readdir(folder)).some((name) => name.endsWith(".json"));
  } catch (error) {
    if (isMissing(error)) return false;
    throw error;
  }
}

/** The same place after merges, or null when the skill or subskill does not exist. */
async function resolvePlace(username: string, place: DataPlace): Promise<DataPlace | null> {
  if (place.area !== "skill") return place;
  const skill = await readSkill(username, place.skillId);
  if (!skill) return null;
  if (place.subskillId == null) return place;
  const subskillId = finalSubskillId(skill, place.subskillId);
  return subskillId === null ? null : { ...place, subskillId };
}

/** One app's file in one place. Gives `fallback` when nothing was saved. Use readAppInSkill to include merged subskills. */
export async function readAppData<T>(username: string, place: DataPlace, app: string, fallback: T): Promise<T> {
  const found = await resolvePlace(username, place);
  return found ? readJsonFileStrict<T>(appFile(username, found, app), fallback) : fallback;
}

/** Read, change and save one app's file as one step. Throws when the skill or subskill does not exist. */
export async function updateAppData<T>(
  username: string,
  place: DataPlace,
  app: string,
  fallback: T,
  change: (current: T) => T | Promise<T>,
): Promise<T> {
  const found = await resolvePlace(username, place);
  if (!found) throw new Error("That skill or subskill does not exist.");
  return updateJsonFile<T>(appFile(username, found, app), fallback, change);
}

export interface SkillAppData<T> {
  /** The subskill this counts for now. Null for the whole skill. */
  subskillId: string | null;
  data: T;
}

/**
 * One app's files across a whole skill, for "all my Python tests". Files of a merged subskill come
 * back under the subskill it was merged into, so two items can have the same subskillId.
 */
export async function readAppInSkill<T>(username: string, skillId: string, app: string): Promise<SkillAppData<T>[]> {
  const skill = await readSkill(username, skillId);
  if (!skill) return [];
  const places = [null, ...skill.subskills.map((item) => item.id)];
  const found = await Promise.all(
    places.map(async (subskillId) => ({
      subskillId: subskillId === null ? null : finalSubskillId(skill, subskillId),
      data: await readJsonFileStrict<T | null>(appFile(username, { area: "skill", skillId, subskillId }, app), null),
    })),
  );
  return found.flatMap(({ subskillId, data }) => (data === null ? [] : [{ subskillId, data }]));
}
