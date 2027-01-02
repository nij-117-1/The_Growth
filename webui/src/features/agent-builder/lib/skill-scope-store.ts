/** Each user's per-skill agent switches. Server only. */
import "server-only";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { readChoices } from "./memory-store";
import { isAgentInSkill, memoryId, setSelectedOnly, setSkill, type SkillRules } from "./skill-scope";

const OFF = "agent-builder.skills-off";
const ONLY = "agent-builder.skills-only";

/** Stored lists, ignoring anything that is not a list of ids. */
function lists(stored: Record<string, unknown>): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(stored).flatMap(([id, value]) => (Array.isArray(value) ? [[id, value.filter((item): item is string => typeof item === "string")]] : [])),
  );
}

export async function readSkillRules(username: string): Promise<SkillRules> {
  const [off, only] = await Promise.all([
    readUserData<Record<string, unknown>>(username, OFF, {}),
    readUserData<Record<string, unknown>>(username, ONLY, {}),
  ]);
  return { off: lists(off), only: lists(only) };
}

export async function saveSkillOff(username: string, agentId: string, subjectId: string, turnedOff: boolean): Promise<void> {
  const rules = await readSkillRules(username);
  if (rules.only[agentId]) {
    await updateUserData<Record<string, unknown>>(username, ONLY, {}, (current) => setSkill({ off: {}, only: lists(current) }, agentId, subjectId, !turnedOff).only);
  } else {
    await updateUserData<Record<string, unknown>>(username, OFF, {}, (current) => setSkill({ off: lists(current), only: {} }, agentId, subjectId, !turnedOff).off);
  }
}

/** Limits an agent to selected skills, or makes it general again. */
export async function saveSelectedOnly(username: string, agentId: string, selected: boolean, subjectIds: readonly string[]): Promise<void> {
  const next = setSelectedOnly(await readSkillRules(username), agentId, selected, subjectIds);
  // Written in this order so a failure between the two never widens a selected agent.
  await updateUserData<Record<string, unknown>>(username, ONLY, {}, () => next.only);
  await updateUserData<Record<string, unknown>>(username, OFF, {}, () => next.off);
}

/** A test for whether an agent can be used in a skill: the active one unless `subjectId` is given. */
export async function agentsInSkill(username: string, subjectId?: string): Promise<(agentId: string) => boolean> {
  const [{ off, only }, scope] = await Promise.all([readSkillRules(username), getMasterSubjectScope(username)]);
  const skill = subjectId ?? scope.activeId;
  return (agentId) => isAgentInSkill(agentId, skill, off, only);
}

/** The agent's memory folder in the user's active skill, or its one folder if the user shares it across skills. */
export async function activeMemoryId(username: string, agentId: string): Promise<string> {
  const [{ activeId, legacyId }, choices] = await Promise.all([getMasterSubjectScope(username), readChoices(username)]);
  return memoryId(agentId, activeId, legacyId, choices[agentId]?.everywhere);
}
