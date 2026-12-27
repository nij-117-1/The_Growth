/**
 * How agents are kept apart between skills (master subjects). Pure.
 *
 * - A skill coach belongs to its own skill, so its id already separates its chats and memory.
 * - Every other agent has chats and memory per skill. The oldest skill keeps what was saved
 *   before skills were separated: untagged chats, and the agent's original memory folder.
 * - A user can turn an agent off for a skill. Everything is on until they do.
 */
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { coachSubjectId } from "./coach-id";

/** Per user: agent id to the ids of the skills it is turned off for. */
export type SkillsOff = Record<string, string[]>;

export function isAgentInSkill(agentId: string, activeId: string | null, off: SkillsOff): boolean {
  if (activeId === null) return true;
  const coachOf = coachSubjectId(agentId);
  return coachOf ? coachOf === activeId : !off[agentId]?.includes(activeId);
}

export function isThreadInSkill(agentId: string, masterSubjectId: unknown, scope: MasterSubjectScope): boolean {
  if (coachSubjectId(agentId) || scope.activeId === null) return true;
  return inMasterSubjectScope({ masterSubjectId: typeof masterSubjectId === "string" ? masterSubjectId : null }, scope);
}

/** Which memory folder an agent uses in a skill: its id, or "<id>@<skillId>". */
export function memoryId(agentId: string, subjectId: string | null, legacyId: string | null): string {
  if (coachSubjectId(agentId) || !subjectId || subjectId === legacyId) return agentId;
  return `${agentId}@${subjectId}`;
}

export function setSkillOff(off: SkillsOff, agentId: string, subjectId: string, turnedOff: boolean): SkillsOff {
  const others = (off[agentId] ?? []).filter((id) => id !== subjectId);
  return { ...off, [agentId]: turnedOff ? [...others, subjectId] : others };
}
