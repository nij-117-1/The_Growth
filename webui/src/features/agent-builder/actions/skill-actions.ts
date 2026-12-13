"use server";

/**
 * Server actions for the Skill Studio: create skills, save new versions, restore
 * an older version, and delete. Each action checks the session first.
 */
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { skills } from "../lib/skill-studio";
import type { StudioBody, StudioResult } from "../lib/studio-config";

const PAGE = "/agent-builder/skills";

export async function createSkillAction(body: StudioBody): Promise<StudioResult> {
  await validateIdentity();
  const result = await skills.create(body);
  revalidatePath(PAGE);
  return result;
}

export async function saveSkillVersionAction(id: string, body: StudioBody, note: string): Promise<StudioResult> {
  await validateIdentity();
  const result = await skills.save(id, body, note);
  revalidatePath(PAGE);
  revalidatePath(`${PAGE}/${id}`);
  return result;
}

export async function restoreSkillVersionAction(id: string, version: number): Promise<StudioResult> {
  await validateIdentity();
  const result = await skills.restore(id, version);
  revalidatePath(PAGE);
  revalidatePath(`${PAGE}/${id}`);
  return result;
}

export async function deleteSkillAction(id: string): Promise<void> {
  await validateIdentity();
  await skills.remove(id);
  revalidatePath(PAGE);
}
