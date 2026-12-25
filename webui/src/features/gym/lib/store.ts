// src/features/gym/lib/store.ts
/** Per-user attempts. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { Attempt } from "../types";
import { normalizeAttempts } from "./attempts";

const NAMESPACE = "gym.attempts";

export async function readAttempts(username: string): Promise<Attempt[]> {
  return normalizeAttempts(await readUserData<unknown>(username, NAMESPACE, []));
}

export async function updateAttempts(username: string, change: (list: Attempt[]) => Attempt[]): Promise<Attempt[]> {
  const next = await updateUserData<unknown>(username, NAMESPACE, [], (stored) =>
    normalizeAttempts(change(normalizeAttempts(stored))),
  );
  return next as Attempt[];
}
