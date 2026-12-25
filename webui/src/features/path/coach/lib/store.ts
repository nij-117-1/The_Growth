/** Wires the Coach Circle rules to the per-user files. */
import "server-only";
import { randomUUID } from "node:crypto";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { PATH_NAMESPACES, readPaths, readScores } from "../../lib/store";
import type { CoachDoc } from "../types";
import { normalizeCoachDoc } from "./rules";
import { createCoachService } from "./service";

export async function readCoachDoc(username: string): Promise<CoachDoc> {
  return normalizeCoachDoc(await readUserData<unknown>(username, PATH_NAMESPACES.coach, null));
}

export const coachService = createCoachService({
  readCoach: readCoachDoc,
  updateCoach: (username, change) =>
    updateUserData<unknown>(username, PATH_NAMESPACES.coach, null, (stored) => change(normalizeCoachDoc(stored))),
  readPaths,
  readScores,
  id: randomUUID,
  now: () => new Date().toISOString(),
});
