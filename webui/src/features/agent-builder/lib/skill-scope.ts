/**
 * How agents are kept apart between skills (master subjects). Pure.
 *
 * - A skill coach belongs to its own skill, so its id already separates its chats and memory.
 * - Every other agent has chats and memory per skill, unless the user gives it one memory for all
 *   skills, which is its original folder. The oldest skill keeps what was saved
 *   before skills were separated: untagged chats, and the agent's original memory folder.
 * - A user can turn an agent off for a skill. A "general" agent is on everywhere until then,
 *   including in skills made later. An agent limited to selected skills is on only in those.
 */
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { coachSubjectId } from "./coach-id";

/** Per user: agent id to the ids of the skills it is turned off for. */
export type SkillsOff = Record<string, string[]>;

/** Per user: agent id to the only skills it is on in. An agent not listed here is general. */
export type SkillsOnly = Record<string, string[]>;

export interface SkillRules {
  off: SkillsOff;
  only: SkillsOnly;
}

export function isAgentInSkill(agentId: string, activeId: string | null, off: SkillsOff, only: SkillsOnly = {}): boolean {
  if (activeId === null) return true;
  const coachOf = coachSubjectId(agentId);
  if (coachOf) return coachOf === activeId;
  return only[agentId] ? only[agentId].includes(activeId) : !off[agentId]?.includes(activeId);
}

export function isThreadInSkill(agentId: string, masterSubjectId: unknown, scope: MasterSubjectScope): boolean {
  if (coachSubjectId(agentId) || scope.activeId === null) return true;
  return inMasterSubjectScope({ masterSubjectId: typeof masterSubjectId === "string" ? masterSubjectId : null }, scope);
}

/** Which memory folder an agent uses in a skill: its id, or "<id>@<skillId>". */
export function memoryId(agentId: string, subjectId: string | null, legacyId: string | null, everywhere = false): string {
  if (everywhere || coachSubjectId(agentId) || !subjectId || subjectId === legacyId) return agentId;
  return `${agentId}@${subjectId}`;
}

export function setSkillOff(off: SkillsOff, agentId: string, subjectId: string, turnedOff: boolean): SkillsOff {
  const others = (off[agentId] ?? []).filter((id) => id !== subjectId);
  return { ...off, [agentId]: turnedOff ? [...others, subjectId] : others };
}

/** Turns an agent on or off in one skill, whichever kind of list it uses. */
export function setSkill({ off, only }: SkillRules, agentId: string, subjectId: string, on: boolean): SkillRules {
  if (!only[agentId]) return { off: setSkillOff(off, agentId, subjectId, !on), only };
  const others = only[agentId].filter((id) => id !== subjectId);
  return { off, only: { ...only, [agentId]: on ? [...others, subjectId] : others } };
}

/**
 * Limits an agent to selected skills, keeping the ones it is on in now, or makes it
 * general again, which turns it on everywhere.
 */
export function setSelectedOnly({ off, only }: SkillRules, agentId: string, selected: boolean, subjectIds: readonly string[]): SkillRules {
  const nextOff = { ...off };
  const nextOnly = { ...only };
  if (selected) nextOnly[agentId] = subjectIds.filter((id) => isAgentInSkill(agentId, id, off, only));
  else delete nextOnly[agentId];
  delete nextOff[agentId];
  return { off: nextOff, only: nextOnly };
}
