"use server";

/**
 * Server actions for MCQ sets that are tied to a skill: the context the form shows, and finishing a set.
 * Every action takes the user from the session. The finish logic lives in lib/finish.ts.
 */
import { z } from "zod";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { readSkillContext } from "../subskills/lib/store";
import { finishSet } from "./lib/finish";
import { subskillContext, type McqContext } from "./lib/mcq-context";
import type { McqFinished } from "../../practice/testing-portal/types";

const SkillId = z.string().min(1).max(100);
const AnswerInput = z.object({
  selected: z.enum(["A", "B", "C", "D"]).optional(),
  wrongTries: z.number().int().min(0).max(50),
  hintUsed: z.boolean(),
  shown: z.boolean(),
});
const FinishInput = z.object({
  setId: z.string().min(1).max(100),
  answers: z.array(AnswerInput).min(1).max(50),
});

async function username(): Promise<string> {
  return (await validateIdentity()).username;
}

/** The skill in use, so the form can offer its subskills by default. Null when none is chosen. */
export async function mcqActiveSkillAction(): Promise<ActionResult<{ id: string; name: string } | null>> {
  return safeAction(async () => {
    const state = await getMasterSubjectsForUser(await username());
    const active = state.subjects.find((s) => s.id === state.activeId);
    return active ? { id: active.id, name: active.name } : null;
  });
}

/** The form's view of one subskill: its stage, last result, and whether a test may start. */
export async function mcqContextAction(skillId: string, subId: string): Promise<ActionResult<McqContext>> {
  return safeAction(async () => {
    const ctx = await readSkillContext(await username(), SkillId.parse(skillId));
    const active = ctx.items.filter((s) => !s.archived);
    const chosen = subId ? active.find((s) => s.id === subId) : undefined;
    if (subId && !chosen) throw new UserFacingError("Subskill not found.");
    return {
      skill: { id: ctx.skill.id, name: ctx.skill.name },
      subskills: active.map((s) => ({ id: s.id, name: s.name, stage: s.stage })),
      selected: chosen ? subskillContext(chosen) : null,
    };
  });
}

export async function finishMcqSetAction(input: unknown): Promise<ActionResult<McqFinished>> {
  return safeAction(async () => {
    const { setId, answers } = FinishInput.parse(input);
    return finishSet(await username(), setId, answers);
  });
}
