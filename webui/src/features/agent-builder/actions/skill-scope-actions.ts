"use server";

/** Turning an agent on or off for single skills. Any signed-in user, for themselves only. */
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { readSkillsOff, saveSkillOff } from "../lib/skill-scope-store";

export interface AgentSkill {
  id: string;
  name: string;
  on: boolean;
}

export async function loadAgentSkills(agentId: string): Promise<{ ok: true; skills: AgentSkill[] } | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  try {
    const [{ subjects }, off] = await Promise.all([getMasterSubjectsForUser(username), readSkillsOff(username)]);
    return { ok: true, skills: subjects.map(({ id, name }) => ({ id, name, on: !off[agentId]?.includes(id) })) };
  } catch (error) {
    console.error("Could not load the agent's skills", error);
    return { ok: false, error: "Could not load your skills. Try again." };
  }
}

export async function setAgentSkill(agentId: string, subjectId: string, on: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  if (typeof agentId !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(agentId)) return { ok: false, error: "Unknown agent." };
  try {
    const { subjects } = await getMasterSubjectsForUser(username);
    if (!subjects.some((subject) => subject.id === subjectId)) return { ok: false, error: "That skill no longer exists." };
    await saveSkillOff(username, agentId, subjectId, on !== true);
    revalidatePath("/chat/agents");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("Could not save the agent's skills", error);
    return { ok: false, error: "Could not save your choice. Try again." };
  }
}
