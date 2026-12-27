/** Each user's coach settings and goal check-ins, by skill id. Server only. */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeCoachSettings, type CoachSettings } from "./coach-settings";

const NAMESPACE = "agent-builder.coach-settings";

type Stored = Record<string, unknown>;

export async function readAllCoachSettings(username: string): Promise<Record<string, CoachSettings>> {
  const stored = await readUserData<Stored>(username, NAMESPACE, {});
  return Object.fromEntries(Object.entries(stored).map(([id, value]) => [id, normalizeCoachSettings(value)]));
}

export async function readCoachSettings(username: string, subjectId: string): Promise<CoachSettings> {
  return normalizeCoachSettings((await readUserData<Stored>(username, NAMESPACE, {}))[subjectId]);
}

export async function updateCoachSettings(username: string, subjectId: string, change: (current: CoachSettings) => CoachSettings): Promise<void> {
  await updateUserData<Stored>(username, NAMESPACE, {}, (stored) => ({ ...stored, [subjectId]: change(normalizeCoachSettings(stored[subjectId])) }));
}
