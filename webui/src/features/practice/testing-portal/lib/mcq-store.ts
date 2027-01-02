/**
 * Server-side storage for MCQ sets, in the v3.2 layout (docs/v3.2/data_storage.md).
 * A set lives in the place it was made for: a subskill, a whole skill, or General (no skill).
 * The answer key never leaves this file except through McqSetView. Server only.
 */
import "server-only";
import { UserFacingError } from "@/lib/action-result";
import { finalSubskillId } from "@/features/user-data/lib/skill-index";
import { listSkills, readAppData, readSkill, updateAppData } from "@/features/user-data/lib/skill-store";
import type { DataPlace } from "@/features/user-data/lib/skill-paths";
import type { McqFormValues } from "../types";
import type { McqSetRecord } from "./mcq-rules";

export const SETS_APP = "mcq-sets";
export const SETTINGS_APP = "mcq-settings";
/** Kept per place: the newest sets. Older ones are dropped from the file. */
export const SETS_KEEP = 50;

/** Where a set is kept, as the address and the browser send it. Null skillId means General. */
export interface Where {
  skillId: string | null;
  subskillId: string | null;
}

/** The place on disk for a where. Throws a message for the person when the skill or subskill is not theirs. */
export async function placeFor(username: string, where: Where): Promise<DataPlace> {
  if (!where.skillId) return { area: "general" };
  const skill = await readSkill(username, where.skillId).catch(() => null);
  if (!skill) throw new UserFacingError("That skill no longer exists.");
  if (!where.subskillId) return { area: "skill", skillId: skill.id, subskillId: null };
  const current = finalSubskillId(skill, where.subskillId);
  const item = skill.subskills.find((candidate) => candidate.id === current);
  if (!current || !item || item.archived) throw new UserFacingError("That subskill no longer exists.");
  return { area: "skill", skillId: skill.id, subskillId: current };
}

/**
 * The topic the model is given for a new set. The server decides it, not the browser:
 * - in a subskill session the topic is that subskill's name;
 * - a topic that is only the name of one of the person's skills is refused, so a skill (the main subject)
 *   is never sent as the topic, even when an older saved draft still holds it.
 */
export async function topicForSet(username: string, where: Where, typed: string): Promise<string> {
  if (where.skillId && where.subskillId) {
    const skill = await readSkill(username, where.skillId).catch(() => null);
    const current = skill ? finalSubskillId(skill, where.subskillId) : null;
    const item = skill?.subskills.find((candidate) => candidate.id === current);
    if (item && !item.archived) return item.name;
  }
  const wanted = typed.trim().toLowerCase();
  const skills = await listSkills(username).catch(() => []);
  if (skills.some((skill) => skill.name.trim().toLowerCase() === wanted)) {
    throw new UserFacingError("That topic is the name of one of your skills. Name the part you want to practise, such as a subtopic.");
  }
  return typed;
}

export async function readSets(username: string, place: DataPlace): Promise<McqSetRecord[]> {
  return readAppData<McqSetRecord[]>(username, place, SETS_APP, []);
}

export async function addSet(username: string, place: DataPlace, record: McqSetRecord): Promise<void> {
  await updateAppData<McqSetRecord[]>(username, place, SETS_APP, [], (list) => [...list, record].slice(-SETS_KEEP));
}

/**
 * Changes one set as one locked step, so two answers at once cannot overwrite each other.
 * `change` returns the reply; it may edit the set in place. Throws when the set does not exist.
 */
export async function changeSet<T>(
  username: string,
  place: DataPlace,
  setId: string,
  change: (record: McqSetRecord) => T,
): Promise<{ record: McqSetRecord; reply: T }> {
  let reply: T | undefined;
  let changed: McqSetRecord | undefined;
  await updateAppData<McqSetRecord[]>(username, place, SETS_APP, [], (list) => {
    const index = list.findIndex((record) => record.id === setId);
    if (index < 0) throw new UserFacingError("That set no longer exists.");
    const record = structuredClone(list[index]);
    reply = change(record);
    changed = record;
    const next = [...list];
    next[index] = record;
    return next;
  });
  return { record: changed as McqSetRecord, reply: reply as T };
}

export type McqSettings = Omit<McqFormValues, "topic" | "past_questions">;

export async function readSettings(username: string, place: DataPlace): Promise<McqSettings | null> {
  return readAppData<McqSettings | null>(username, place, SETTINGS_APP, null);
}

export async function saveSettings(username: string, place: DataPlace, settings: McqSettings): Promise<void> {
  await updateAppData<McqSettings | null>(username, place, SETTINGS_APP, null, () => settings);
}
