/**
 * Every agent defined in code for one user: the prebuilt ones, with that user's changes, and a coach
 * for each of their skills. Server only.
 */
import "server-only";
import { readMasterSubjectFile } from "@/features/master-subject/lib/store";
import { skillCoachDefinition } from "../prebuilt/agents/skill-coach";
import { findPrebuilt, PREBUILT_AGENTS } from "../prebuilt/registry";
import type { PrebuiltAgent } from "../prebuilt/types";
import { coachSubjectId } from "./coach-id";
import { readAllCoachSettings, readCoachSettings } from "./coach-settings-store";
import { editedAgent } from "./agent-tools";
import { allPrebuiltEdits, prebuiltSettings } from "./prebuilt-store";

/** A coach is found only for one of this user's own skills. Whether it is switched on is checked separately. */
export async function findAgentDefinition(id: string, username: string): Promise<PrebuiltAgent | undefined> {
  const subjectId = coachSubjectId(id);
  if (!subjectId) {
    const agent = findPrebuilt(id);
    return agent && editedAgent(agent, (await prebuiltSettings(username, id)).edits);
  }
  const subject = (await readMasterSubjectFile(username)).subjects.find((item) => item.id === subjectId);
  return subject && skillCoachDefinition(subject, await readCoachSettings(username, subjectId));
}

export async function userAgentDefinitions(username: string): Promise<PrebuiltAgent[]> {
  const { subjects } = await readMasterSubjectFile(username);
  const settings = await readAllCoachSettings(username);
  const edits = await allPrebuiltEdits(username);
  return [...PREBUILT_AGENTS.map((agent) => editedAgent(agent, edits[agent.id])), ...subjects.map((subject) => skillCoachDefinition(subject, settings[subject.id]))];
}
