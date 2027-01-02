/**
 * Keeps a skill's goal in Promise Land (Tasks, "To myself"). Server only: it reads and writes the
 * user's promise-land document under the same read-modify-write as the Promises actions.
 */
import "server-only";
import { normalizePromises, PROMISE_NAMESPACE, withSkillGoal, withSkillName } from "@/features/promise-land/lib/promises";
import type { PromiseDocument } from "@/features/promise-land/types";
import { updateUserData } from "@/features/user-data/lib/user-data-store";

export async function syncSkillGoal(username: string, skill: { id: string; name: string }, goal: string): Promise<void> {
  await updateUserData<PromiseDocument>(username, PROMISE_NAMESPACE, { items: [] }, (current) => ({
    items: withSkillGoal(normalizePromises(current.items), skill, goal),
  }));
}

export async function syncSkillName(username: string, skill: { id: string; name: string }): Promise<void> {
  await updateUserData<PromiseDocument>(username, PROMISE_NAMESPACE, { items: [] }, (current) => ({
    items: withSkillName(normalizePromises(current.items), skill),
  }));
}
