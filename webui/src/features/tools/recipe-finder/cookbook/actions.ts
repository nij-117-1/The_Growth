"use server";

import { randomUUID } from "node:crypto";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { MAX_DISHES, dishSchema, type Dish, type DishInput } from "./dish";

const NAMESPACE = "cookbook";

export async function listDishesAction(): Promise<Dish[]> {
  const { username } = await validateIdentity();
  return readUserData<Dish[]>(username, NAMESPACE, []);
}

export async function saveDishAction(input: DishInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  const parsed = dishSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the form." };
  const now = new Date();
  const dish: Dish = { ...parsed.data, id: randomUUID(), day: dateKey(now) };
  let full = false;
  try {
    await updateUserData<Dish[]>(username, NAMESPACE, [], (list) => {
      full = list.length >= MAX_DISHES;
      return full ? list : [dish, ...list];
    });
  } catch (error) {
    console.error("[cookbook] could not save:", error);
    return { ok: false, error: "Could not save. Your text is kept. Try again." };
  }
  if (full) return { ok: false, error: `Your cookbook holds ${MAX_DISHES} dishes. Delete one first.` };
  await recordActivity(username, [{ key: `tools:dish:${dish.id}`, day: dish.day, at: now.toISOString(), source: "tools", area: "life", proof: "self", label: "Cooked a dish" }]);
  return { ok: true };
}

export async function deleteDishAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  try {
    await updateUserData<Dish[]>(username, NAMESPACE, [], (list) => list.filter((dish) => dish.id !== id));
  } catch (error) {
    console.error("[cookbook] could not delete:", error);
    return { ok: false, error: "Could not delete. Try again." };
  }
  await removeActivity(username, [`tools:dish:${String(id).slice(0, 64)}`]);
  return { ok: true };
}
