"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { findLadder } from "./ladders";
import { applyCheck } from "./lib/progress";
import { updateLadder } from "./lib/store";

export type SkillResult = { ok: true } | { ok: false; error: string };

const FAILED: SkillResult = { ok: false, error: "Could not save. Your earlier progress is unchanged. Try again." };
const id = z.string().regex(/^[a-z0-9-]{1,60}$/);

async function save(ladderId: string, run: () => Promise<void>): Promise<SkillResult> {
  try {
    await run();
    revalidatePath("/skills");
    revalidatePath(`/skills/${ladderId}`);
    return { ok: true };
  } catch (error) {
    console.error("[skills] Could not save:", error);
    return FAILED;
  }
}

export async function saveCheckAction(ladderId: string, ticked: string[]): Promise<SkillResult> {
  const { username } = await validateIdentity();
  const ladder = findLadder(id.parse(ladderId));
  if (!ladder) return FAILED;
  const steps = z.array(id).max(100).parse(ticked);
  return save(ladder.id, () => updateLadder(username, ladder.id, (current) => applyCheck(ladder, current, steps, dateKey(new Date()))));
}

/** Mark a step as done for real. Doing it again on a later day refreshes it. */
export async function completeStepAction(ladderId: string, stepId: string, note: string, confirmedInPerson: boolean): Promise<SkillResult> {
  const { username } = await validateIdentity();
  const ladder = findLadder(id.parse(ladderId));
  const step = ladder?.steps.find((item) => item.id === stepId);
  if (!ladder || !step) return FAILED;
  if (step.inPerson && confirmedInPerson !== true) return { ok: false, error: "Confirm that you did this with a qualified person." };
  const text = z.string().max(1000).parse(note).trim();
  const day = dateKey(new Date());
  return save(ladder.id, async () => {
    await updateLadder(username, ladder.id, (current) => ({
      ...current,
      steps: { ...current.steps, [step.id]: { day, how: "real", ...(text ? { note: text } : {}) } },
    }));
    // The log gets the fixed step title, never the note.
    await recordActivity(username, [{ key: `skill:${ladder.id}:${step.id}:${day}`, day, at: new Date().toISOString(), source: "skills", area: ladder.area, proof: "self", label: `${ladder.title}: ${step.title}`.slice(0, 120) }]);
  });
}

export async function undoStepAction(ladderId: string, stepId: string): Promise<SkillResult> {
  const { username } = await validateIdentity();
  const ladder = findLadder(id.parse(ladderId));
  if (!ladder) return FAILED;
  const step = id.parse(stepId);
  return save(ladder.id, async () => {
    let day: string | undefined;
    await updateLadder(username, ladder.id, (current) => {
      day = current.steps[step]?.day;
      const steps = { ...current.steps };
      delete steps[step];
      return { ...current, steps };
    });
    if (day) await removeActivity(username, [`skill:${ladder.id}:${step}:${day}`]);
  });
}
