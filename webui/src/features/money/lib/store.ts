/** Per-user budget sheet. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeBudget, type Budget } from "./budget";

const NAMESPACE = "money.budget";

export async function readBudget(username: string): Promise<Budget> {
  return normalizeBudget(await readUserData<unknown>(username, NAMESPACE, null));
}

export async function updateBudget(username: string, change: (budget: Budget) => Budget): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, null, (stored) => change(normalizeBudget(stored)));
}
