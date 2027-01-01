"use server";

/**
 * Server actions for one skill's subskills. Each one is scoped to the signed-in user and checks that
 * the skill is theirs. Expected failures return { ok: false, error } with a message written for the user.
 */
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { listRoadmaps } from "@/features/learning/roadmap/lib/db";
import { safeAction, type ActionResult } from "@/lib/action-result";
import { startStage, STAGES, type Attempt, type Stage } from "./lib/stage";
import { readSkillContext, changeSubskills } from "./lib/store";
import {
  addSubSkill,
  cleanName,
  mergeSubSkills,
  moveSubSkill,
  NAME_MAX,
  recordAttempt,
  removeSubSkill,
  renameSubSkill,
  setArchived,
  setFocus,
  setStageByHand,
  type SubSkill,
} from "./lib/subskill-list";

const SkillId = z.string().min(1).max(100);
const ItemId = z.string().min(1).max(100);
const Name = z.string().max(NAME_MAX * 2);
const StageValue = z.enum(STAGES);

async function username(): Promise<string> {
  return (await validateIdentity()).username;
}

export async function addSubskillAction(skillId: string, name: string): Promise<ActionResult<SubSkill[]>> {
  return safeAction(async () => {
    const user = await username();
    const ctx = await readSkillContext(user, SkillId.parse(skillId));
    const start: Stage = startStage({ beginner: ctx.skill.beginner });
    const id = crypto.randomUUID();
    return changeSubskills(user, skillId, (list) =>
      addSubSkill(list, { id, name: Name.parse(name), stage: start, now: new Date().toISOString() }),
    );
  });
}

export async function renameSubskillAction(skillId: string, id: string, name: string): Promise<ActionResult<SubSkill[]>> {
  return safeAction(async () =>
    changeSubskills(await username(), SkillId.parse(skillId), (list) =>
      renameSubSkill(list, ItemId.parse(id), Name.parse(name)),
    ),
  );
}

export async function moveSubskillAction(skillId: string, id: string, toIndex: number): Promise<ActionResult<SubSkill[]>> {
  return safeAction(async () =>
    changeSubskills(await username(), SkillId.parse(skillId), (list) =>
      moveSubSkill(list, ItemId.parse(id), z.number().int().parse(toIndex)),
    ),
  );
}

export async function setArchivedAction(skillId: string, id: string, archived: boolean): Promise<ActionResult<SubSkill[]>> {
  return safeAction(async () =>
    changeSubskills(await username(), SkillId.parse(skillId), (list) =>
      setArchived(list, ItemId.parse(id), z.boolean().parse(archived)),
    ),
  );
}

export async function setFocusAction(skillId: string, id: string, on: boolean): Promise<ActionResult<SubSkill[]>> {
  return safeAction(async () =>
    changeSubskills(await username(), SkillId.parse(skillId), (list) =>
      setFocus(list, ItemId.parse(id), z.boolean().parse(on)),
    ),
  );
}

export async function removeSubskillAction(skillId: string, id: string): Promise<ActionResult<SubSkill[]>> {
  return safeAction(async () =>
    changeSubskills(await username(), SkillId.parse(skillId), (list) => removeSubSkill(list, ItemId.parse(id))),
  );
}

export async function mergeSubskillsAction(skillId: string, fromId: string, intoId: string): Promise<ActionResult<SubSkill[]>> {
  return safeAction(async () =>
    changeSubskills(await username(), SkillId.parse(skillId), (list) =>
      mergeSubSkills(list, ItemId.parse(fromId), ItemId.parse(intoId)),
    ),
  );
}

export async function setStageByHandAction(skillId: string, id: string, stage: string): Promise<ActionResult<SubSkill[]>> {
  return safeAction(async () =>
    changeSubskills(await username(), SkillId.parse(skillId), (list) =>
      setStageByHand(list, ItemId.parse(id), StageValue.parse(stage)),
    ),
  );
}

/** Used by the result recorder (F3). Not called from the page yet. */
export async function recordSubskillResultAction(
  skillId: string,
  id: string,
  attempt: Attempt,
): Promise<ActionResult<SubSkill[]>> {
  return safeAction(async () =>
    changeSubskills(await username(), SkillId.parse(skillId), (list) => recordAttempt(list, ItemId.parse(id), attempt)),
  );
}

/**
 * Candidate names from this skill's roadmaps, minus the ones already in the list. Nothing is saved:
 * the person picks which to add. Uses the roadmap only, no AI call.
 */
export async function suggestSubskillsAction(skillId: string): Promise<ActionResult<string[]>> {
  return safeAction(async () => {
    const user = await username();
    const ctx = await readSkillContext(user, SkillId.parse(skillId));
    const roadmaps = await listRoadmaps(user, { activeId: skillId, legacyId: ctx.legacyId });
    const have = new Set(ctx.items.map((s) => cleanName(s.name).toLowerCase()));
    const seen = new Set<string>();
    const out: string[] = [];
    for (const roadmap of roadmaps) {
      for (const topic of roadmap.main_topics) {
        const title = cleanName(topic.title).slice(0, NAME_MAX);
        const key = title.toLowerCase();
        if (!title || have.has(key) || seen.has(key)) continue;
        seen.add(key);
        out.push(title);
        if (out.length >= 20) return out;
      }
    }
    return out;
  });
}
