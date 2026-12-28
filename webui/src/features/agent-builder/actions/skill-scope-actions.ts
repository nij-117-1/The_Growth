"use server";

/** Turning an agent on or off for single skills. Any signed-in user, for themselves only. */
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { isAgentInSkill } from "../lib/skill-scope";
import { readSkillRules, saveSelectedOnly, saveSkillOff } from "../lib/skill-scope-store";

export interface AgentSkill {
  id: string;
  name: string;
  on: boolean;
}

export interface AgentSkills {
  ok: true;
  skills: AgentSkill[];
  /** True when the agent is limited to selected skills. */
  selected: boolean;
  activeId: string | null;
}

type Result = { ok: true } | { ok: false; error: string };

const AGENT_ID = /^[A-Za-z0-9_-]{1,100}$/;

function refresh() {
  revalidatePath("/chat/agents");
  revalidatePath("/dashboard");
  revalidatePath("/agent-builder/by-skill");
}

export async function loadAgentSkills(agentId: string): Promise<AgentSkills | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  try {
    const [{ subjects, activeId }, { off, only }] = await Promise.all([getMasterSubjectsForUser(username), readSkillRules(username)]);
    return {
      ok: true,
      activeId,
      selected: Boolean(only[agentId]),
      skills: subjects.map(({ id, name }) => ({ id, name, on: isAgentInSkill(agentId, id, off, only) })),
    };
  } catch (error) {
    console.error("Could not load the agent's skills", error);
    return { ok: false, error: "Could not load your skills. Try again." };
  }
}

export async function setAgentSkill(agentId: string, subjectId: string, on: boolean): Promise<Result> {
  const { username } = await validateIdentity();
  if (typeof agentId !== "string" || !AGENT_ID.test(agentId)) return { ok: false, error: "Unknown agent." };
  try {
    const { subjects } = await getMasterSubjectsForUser(username);
    if (!subjects.some((subject) => subject.id === subjectId)) return { ok: false, error: "That skill no longer exists." };
    await saveSkillOff(username, agentId, subjectId, on !== true);
    refresh();
    return { ok: true };
  } catch (error) {
    console.error("Could not save the agent's skills", error);
    return { ok: false, error: "Could not save your choice. Try again." };
  }
}

export async function setAgentSelectedOnly(agentId: string, selected: boolean): Promise<Result> {
  const { username } = await validateIdentity();
  if (typeof agentId !== "string" || !AGENT_ID.test(agentId)) return { ok: false, error: "Unknown agent." };
  try {
    const { subjects } = await getMasterSubjectsForUser(username);
    await saveSelectedOnly(username, agentId, selected === true, subjects.map((subject) => subject.id));
    refresh();
    return { ok: true };
  } catch (error) {
    console.error("Could not save the agent's skills", error);
    return { ok: false, error: "Could not save your choice. Try again." };
  }
}
