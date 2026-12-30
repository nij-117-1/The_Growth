/** Server Actions for the money tools. The owner comes from validateIdentity(). */
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { templateStages } from "@/features/path/map/lib/templates";
import { buildStages, pickStageId } from "@/features/path/map/lib/stages";
import { updatePaths } from "@/features/path/lib/store";
import { LIMITS, PathSchema, type ActionResult } from "@/features/path/types";
import { BUDGET_LIMITS, LinesSchema, MonthSchema } from "./lib/budget";
import { TURNS } from "./lib/practice";
import { updateBudget } from "./lib/store";

const FAILED = "That could not be saved. What you typed is still here, so try again.";

export async function saveMonthAction(month: string, lines: unknown): Promise<ActionResult<null>> {
  const { username } = await validateIdentity();
  const parsedMonth = MonthSchema.safeParse(month);
  const parsed = LinesSchema.safeParse(lines);
  if (!parsedMonth.success || !parsed.success) {
    return { ok: false, error: parsed.error?.issues[0]?.message ?? parsedMonth.error?.issues[0]?.message ?? FAILED };
  }
  try {
    let full = false;
    await updateBudget(username, (budget) => {
      full = !budget[parsedMonth.data] && Object.keys(budget).length >= BUDGET_LIMITS.months;
      return full ? budget : { ...budget, [parsedMonth.data]: parsed.data };
    });
    if (full) return { ok: false, error: `You can keep ${BUDGET_LIMITS.months} months. Delete an old one first.` };
  } catch (error) {
    console.error("[money] Could not save the budget:", error);
    return { ok: false, error: FAILED };
  }
  if (parsed.data.length) {
    await recordActivity(username, [
      { key: `money-budget:${parsedMonth.data}`, day: await getDeviceDay(), at: null, source: "tools", area: "life", proof: "self", label: "Monthly money check" },
    ]);
  } else {
    // An emptied sheet is no longer a monthly check, so drop any earlier credit for it.
    await removeActivity(username, [`money-budget:${parsedMonth.data}`]);
  }
  revalidatePath("/personal/budget");
  return { ok: true, data: null };
}

export async function deleteMonthAction(month: string): Promise<ActionResult<null>> {
  const { username } = await validateIdentity();
  const parsed = MonthSchema.safeParse(month);
  if (!parsed.success) return { ok: false, error: "That month was not found." };
  try {
    await updateBudget(username, (budget) => Object.fromEntries(Object.entries(budget).filter(([key]) => key !== parsed.data)));
  } catch (error) {
    console.error("[money] Could not delete the month:", error);
    return { ok: false, error: "That could not be deleted. Try again." };
  }
  await removeActivity(username, [`money-budget:${parsed.data}`]);
  revalidatePath("/personal/budget");
  return { ok: true, data: null };
}

/** Records a finished practice month, once a day. */
export async function finishPracticeAction(picks: number[]): Promise<ActionResult<null>> {
  const { username } = await validateIdentity();
  const valid = Array.isArray(picks) && picks.length === TURNS.length && picks.every((pick, index) => Number.isInteger(pick) && pick >= 0 && pick < TURNS[index].choices.length);
  if (!valid) return { ok: false, error: "That month is not complete yet." };
  try {
    const day = await getDeviceDay();
    await recordActivity(username, [
      { key: `money-practice:${day}`, day, at: null, source: "tools", area: "life", proof: "session", label: "Practice money month" },
    ]);
  } catch (error) {
    console.error("[money] Could not record the practice month:", error);
    return { ok: false, error: "This month could not be saved to your activity log. Your choices are still here, so try again." };
  }
  return { ok: true, data: null };
}

/** Adds the money path beside any other path, without replacing the one being worked on. */
export async function addMoneyPathAction(): Promise<ActionResult<null>> {
  const { username } = await validateIdentity();
  const goal = "Look after my money";
  try {
    let full = false;
    await updatePaths(username, (doc) => {
      if (doc.paths.some((path) => path.goal === goal)) return doc;
      if (doc.paths.length >= LIMITS.paths) {
        full = true;
        return doc;
      }
      const stages = buildStages(templateStages("general", "Money", goal), randomUUID);
      const now = new Date().toISOString();
      const path = PathSchema.parse({ id: randomUUID(), goal, field: "Money", pack: "general", stages, stageId: pickStageId(stages, ""), createdAt: now, updatedAt: now });
      return { activeId: doc.activeId ?? path.id, paths: [...doc.paths, path] };
    });
    if (full) return { ok: false, error: `You can keep ${LIMITS.paths} paths. Delete one on the Path map first.` };
  } catch (error) {
    console.error("[money] Could not add the money path:", error);
    return { ok: false, error: "Could not add the path. Try again." };
  }
  revalidatePath("/path", "layout");
  return { ok: true, data: null };
}
