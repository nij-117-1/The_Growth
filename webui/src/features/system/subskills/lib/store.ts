/**
 * Per-user subskill storage, server-only. One user-data namespace ("subskills") keyed by skill id.
 * Every call checks that the skill belongs to the signed-in user first. A failed rule throws before
 * anything is written, so a bad change never saves.
 */
import "server-only";
import { readMasterSubjectFile } from "@/features/master-subject/lib/store";
import { UserFacingError } from "@/lib/action-result";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { findOwnedSkill, isBeginner } from "./skill-access";
import { normalizeSubSkills, type Result, type SubSkill } from "./subskill-list";

const NAMESPACE = "subskills";

export interface SkillContext {
  skill: { id: string; name: string; beginner: boolean };
  /** For recognising untagged roadmaps, as the roadmap store does. */
  legacyId: string | null;
  items: SubSkill[];
}

async function ownedSkill(username: string, skillId: string) {
  const file = await readMasterSubjectFile(username);
  const skill = findOwnedSkill(file.subjects, skillId);
  if (!skill) throw new UserFacingError("Skill not found.");
  return { skill, legacyId: file.legacyId ?? null };
}

export async function readSkillContext(username: string, skillId: string): Promise<SkillContext> {
  const { skill, legacyId } = await ownedSkill(username, skillId);
  const stored = await readUserData<Record<string, unknown>>(username, NAMESPACE, {});
  const items = normalizeSubSkills(stored && typeof stored === "object" ? stored[skillId] : []);
  return { skill: { id: skill.id, name: skill.name, beginner: isBeginner(skill) }, legacyId, items };
}

/**
 * Runs one change on a skill's list under the file lock. Throws UserFacingError when the rule says no,
 * and then nothing is written.
 */
export async function changeSubskills(
  username: string,
  skillId: string,
  change: (list: SubSkill[]) => Result<SubSkill[]>,
): Promise<SubSkill[]> {
  await ownedSkill(username, skillId);
  let saved: SubSkill[] = [];
  await updateUserData<Record<string, unknown>>(username, NAMESPACE, {}, (stored) => {
    const all = stored && typeof stored === "object" && !Array.isArray(stored) ? { ...stored } : {};
    const current = normalizeSubSkills(all[skillId]);
    const result = change(current);
    if (!result.ok) throw new UserFacingError(result.error);
    saved = result.list;
    all[skillId] = result.list;
    return all;
  });
  return saved;
}
