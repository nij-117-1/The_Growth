/** Per-user calm moments, self-ratings, notes and bounce-backs. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeInner, type Inner } from "./calm";

const NAMESPACE = "gym.feel.inner";

export async function readInner(username: string): Promise<Inner> {
  return normalizeInner(await readUserData<unknown>(username, NAMESPACE, {}));
}

export async function updateInner(username: string, change: (data: Inner) => Inner): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, {}, (stored) => normalizeInner(change(normalizeInner(stored))));
}
