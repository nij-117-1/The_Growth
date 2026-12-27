/** Each user's per-skill agent switches. Server only. */
import "server-only";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { isAgentInSkill, memoryId, setSkillOff, type SkillsOff } from "./skill-scope";

const NAMESPACE = "agent-builder.skills-off";

export async function readSkillsOff(username: string): Promise<SkillsOff> {
  const stored = await readUserData<Record<string, unknown>>(username, NAMESPACE, {});
  return Object.fromEntries(
    Object.entries(stored).map(([id, value]) => [id, Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []]),
  );
}

export async function saveSkillOff(username: string, agentId: string, subjectId: string, turnedOff: boolean): Promise<void> {
  await updateUserData<SkillsOff>(username, NAMESPACE, {}, (current) => setSkillOff(current, agentId, subjectId, turnedOff));
}

/** A test for whether an agent can be used in a skill: the active one unless `subjectId` is given. */
export async function agentsInSkill(username: string, subjectId?: string): Promise<(agentId: string) => boolean> {
  const [off, scope] = await Promise.all([readSkillsOff(username), getMasterSubjectScope(username)]);
  const skill = subjectId ?? scope.activeId;
  return (agentId) => isAgentInSkill(agentId, skill, off);
}

/** The agent's memory folder in the user's active skill. */
export async function activeMemoryId(username: string, agentId: string): Promise<string> {
  const { activeId, legacyId } = await getMasterSubjectScope(username);
  return memoryId(agentId, activeId, legacyId);
}
