"use server";
/**
 * Skill and subskill changes for Dashboard v2, saved in the v3.2 layout (docs/v3.2/data_storage.md).
 * The username always comes from validateIdentity(). The rules for names and archiving are in
 * subskill-edit.ts; the store keeps the rest (an id never changes, and a subskill with saved work
 * is archived, not deleted).
 */
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { MASTER_SUBJECT_KINDS, type MasterSubjectKind } from "@/features/master-subject/types";
import { SUBSKILL_LEVELS } from "@/features/user-data/lib/skill-index";
import { createSkill, updateSkill } from "@/features/user-data/lib/skill-store";
import { ensureSkillProject } from "./skill-project";
import { cleanSubskillName, withArchived, withLevel, withNewSubskill, withRenamed, SUBSKILL_NAME_MAX } from "./subskill-edit";

export type V2ActionResult = { ok: true; id?: string } | { ok: false; error: string };

const GENERIC = "Could not save. Please try again.";
const fail = (error: string): V2ActionResult => ({ ok: false, error });

/** A rule message from the store or the subskill rules is shown as it is; anything else is generic. */
const messageOf = (error: unknown): string =>
  error instanceof Error && error.message.length < 200 && !/[\\/]/.test(error.message) ? error.message : GENERIC;

const isKind = (value: unknown): value is MasterSubjectKind =>
  (MASTER_SUBJECT_KINDS as readonly unknown[]).includes(value);

export async function createSkillV2(input: { name: unknown; kind: unknown }): Promise<V2ActionResult> {
  const { username } = await validateIdentity();
  const name = cleanSubskillName(input?.name);
  if (!name) return fail(`Give the skill a name of 1 to ${SUBSKILL_NAME_MAX} characters.`);
  if (!isKind(input.kind)) return fail("Choose what kind of skill this is.");
  try {
    const skill = await createSkill(username, { name, kind: input.kind });
    // The skill's project in Tasks is made now. If this fails, the Tasks tab makes it on first use.
    await ensureSkillProject(username, skill.id, skill.name).catch((error) => console.error("[dashboard-v2] Could not make the skill's project:", error));
    revalidatePath("/dashboard");
    return { ok: true, id: skill.id };
  } catch (error) {
    console.error("[dashboard-v2] Could not create a skill:", error);
    return fail(GENERIC);
  }
}

export async function addSubskillV2(skillId: string, name: unknown): Promise<V2ActionResult> {
  const { username } = await validateIdentity();
  const clean = cleanSubskillName(name);
  if (!clean) return fail(`Give the subskill a name of 1 to ${SUBSKILL_NAME_MAX} characters.`);
  try {
    await updateSkill(username, skillId, (skill) => withNewSubskill(skill, clean, randomUUID()));
    revalidatePath(`/dashboard/skills/${skillId}`);
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("[dashboard-v2] Could not add a subskill:", error);
    return fail(messageOf(error));
  }
}

export async function renameSubskillV2(skillId: string, subskillId: string, name: unknown): Promise<V2ActionResult> {
  const { username } = await validateIdentity();
  const clean = cleanSubskillName(name);
  if (!clean) return fail(`Give the subskill a name of 1 to ${SUBSKILL_NAME_MAX} characters.`);
  try {
    await updateSkill(username, skillId, (skill) => withRenamed(skill, subskillId, clean));
    revalidatePath(`/dashboard/skills/${skillId}`);
    return { ok: true };
  } catch (error) {
    console.error("[dashboard-v2] Could not rename a subskill:", error);
    return fail(messageOf(error));
  }
}

/** Archive keeps the subskill's work. Bringing it back needs no other change. */
export async function setSubskillArchivedV2(skillId: string, subskillId: string, archived: boolean): Promise<V2ActionResult> {
  const { username } = await validateIdentity();
  try {
    await updateSkill(username, skillId, (skill) => withArchived(skill, subskillId, archived === true));
    revalidatePath(`/dashboard/skills/${skillId}`);
    return { ok: true };
  } catch (error) {
    console.error("[dashboard-v2] Could not change a subskill:", error);
    return fail(messageOf(error));
  }
}

/** The person's own choice of level. It gives no XP. */
export async function setSubskillLevelV2(skillId: string, subskillId: string, level: string | null): Promise<V2ActionResult> {
  const { username } = await validateIdentity();
  const chosen = SUBSKILL_LEVELS.find((item) => item === level) ?? null;
  if (level !== null && !chosen) return fail("Choose a level from the list.");
  try {
    await updateSkill(username, skillId, (skill) => withLevel(skill, subskillId, chosen, "you"));
    revalidatePath(`/dashboard/skills/${skillId}`);
    return { ok: true };
  } catch (error) {
    console.error("[dashboard-v2] Could not set a level:", error);
    return fail(messageOf(error));
  }
}
