/**
 * The rules for changing a skill's subskills, as pure functions. Used by actions.ts, and tested in
 * subskill-edit.test.ts. Names are 1 to 80 characters after trimming, and unique among active subskills.
 */
import type { SkillIndex, Subskill } from "@/features/user-data/lib/skill-index";

export const SUBSKILL_NAME_MAX = 80;

/** The trimmed name, or null when it is empty or too long. */
export function cleanSubskillName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim();
  return name.length >= 1 && name.length <= SUBSKILL_NAME_MAX ? name : null;
}

/** True when another active subskill already has this name. Case is ignored. */
export function nameTaken(skill: Pick<SkillIndex, "subskills">, name: string, exceptId: string | null): boolean {
  const wanted = name.toLowerCase();
  return skill.subskills.some((item) => item.id !== exceptId && !item.archived && item.name.toLowerCase() === wanted);
}

export function withNewSubskill(skill: SkillIndex, name: string, id: string): SkillIndex {
  if (nameTaken(skill, name, null)) throw new Error("A subskill with that name already exists.");
  const item: Subskill = { id, name, archived: false, mergedInto: null };
  return { ...skill, subskills: [...skill.subskills, item] };
}

export function withRenamed(skill: SkillIndex, subskillId: string, name: string): SkillIndex {
  if (!skill.subskills.some((item) => item.id === subskillId)) throw new Error("That subskill does not exist.");
  if (nameTaken(skill, name, subskillId)) throw new Error("A subskill with that name already exists.");
  return { ...skill, subskills: skill.subskills.map((item) => (item.id === subskillId ? { ...item, name } : item)) };
}

export function withArchived(skill: SkillIndex, subskillId: string, archived: boolean): SkillIndex {
  if (!skill.subskills.some((item) => item.id === subskillId)) throw new Error("That subskill does not exist.");
  return { ...skill, subskills: skill.subskills.map((item) => (item.id === subskillId ? { ...item, archived } : item)) };
}
