/** Per-user check-ins. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { CheckIn } from "../types";
import { normalizeCheckIns } from "./checkins";

const NAMESPACE = "gym.feel.checkins";

export async function readCheckIns(username: string): Promise<CheckIn[]> {
  return normalizeCheckIns(await readUserData<unknown>(username, NAMESPACE, []));
}

export async function updateCheckIns(username: string, change: (list: CheckIn[]) => CheckIn[]): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, [], (stored) =>
    normalizeCheckIns(change(normalizeCheckIns(stored))),
  );
}
