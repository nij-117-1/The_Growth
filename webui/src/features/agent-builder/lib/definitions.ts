/** Every agent defined in code for one user: the prebuilt ones and a coach for each of their skills. Server only. */
import "server-only";
import { readMasterSubjectFile } from "@/features/master-subject/lib/store";
import { skillCoachDefinition } from "../prebuilt/agents/skill-coach";
import { findPrebuilt, PREBUILT_AGENTS } from "../prebuilt/registry";
import type { PrebuiltAgent } from "../prebuilt/types";
import { coachSubjectId } from "./coach-id";
import { readAllCoachSettings, readCoachSettings } from "./coach-settings-store";

/** A coach is found only for one of this user's own skills. Whether it is switched on is checked separately. */
export async function findAgentDefinition(id: string, username: string): Promise<PrebuiltAgent | undefined> {
  const subjectId = coachSubjectId(id);
  if (!subjectId) return findPrebuilt(id);
  const subject = (await readMasterSubjectFile(username)).subjects.find((item) => item.id === subjectId);
  return subject && skillCoachDefinition(subject, await readCoachSettings(username, subjectId));
}

export async function userAgentDefinitions(username: string): Promise<PrebuiltAgent[]> {
  const { subjects } = await readMasterSubjectFile(username);
  const settings = await readAllCoachSettings(username);
  return [...PREBUILT_AGENTS, ...subjects.map((subject) => skillCoachDefinition(subject, settings[subject.id]))];
}
