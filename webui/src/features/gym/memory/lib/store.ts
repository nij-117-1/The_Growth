/** Per-user memory palaces. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizePalaces, type Palace } from "./palace";

const NAMESPACE = "gym.palaces";

export async function readPalaces(username: string): Promise<Palace[]> {
  return normalizePalaces(await readUserData<unknown>(username, NAMESPACE, []));
}

export async function updatePalaces(username: string, change: (list: Palace[]) => Palace[]): Promise<Palace[]> {
  const next = await updateUserData<unknown>(username, NAMESPACE, [], (stored) =>
    normalizePalaces(change(normalizePalaces(stored))),
  );
  return next as Palace[];
}
