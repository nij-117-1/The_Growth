/** Per-user maths progress. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { applyMaths, normalizeMaths, type MathsAnswer, type MathsProgress } from "./progress";

const NAMESPACE = "gym.maths";

export async function readMaths(username: string): Promise<MathsProgress> {
  return normalizeMaths(await readUserData<unknown>(username, NAMESPACE, {}));
}

export async function saveMaths(username: string, answers: MathsAnswer[], placement: boolean): Promise<MathsProgress> {
  const next = await updateUserData<unknown>(username, NAMESPACE, {}, (stored) => applyMaths(normalizeMaths(stored), answers, new Date(), placement));
  return next as MathsProgress;
}
