/** The agents this user can open in Chat. Server only. */
import "server-only";
import { listA2AAgents } from "@/features/agent-builder/lib/a2a-agent-store";
import { listAgents } from "@/features/agent-builder/lib/agent-store";
import { personalState } from "@/features/agent-builder/lib/personal-store";
import { enabledPrebuiltIds } from "@/features/agent-builder/lib/prebuilt-store";
import { agentsInSkill } from "@/features/agent-builder/lib/skill-scope-store";
import { PREBUILT_AGENTS } from "@/features/agent-builder/prebuilt/registry";
import type { WorkspaceAgent } from "./catalog";

/** Those in one skill: the active one unless `subjectId` is given. */
export async function listWorkspaceAgents(username: string, subjectId?: string): Promise<WorkspaceAgent[]> {
  const [all, inSkill] = await Promise.all([listAllAgents(username), agentsInSkill(username, subjectId)]);
  return all.filter((agent) => inSkill(agent.id));
}

/** Every one, whatever skill it is switched on in. Coaches are not included. */
export async function listAllAgents(username: string): Promise<WorkspaceAgent[]> {
  const [enabled, personal, shared, remote] = await Promise.all([
    enabledPrebuiltIds(username),
    personalState(username),
    listAgents(),
    listA2AAgents(),
  ]);
  const all: WorkspaceAgent[] = [
    ...personal.agents.map((a) => ({ id: a.id, name: `${a.avatar} ${a.name}`, description: a.description ?? "", source: "Yours" })),
    ...PREBUILT_AGENTS.filter((a) => enabled.has(a.id)).map((a) => ({ id: a.id, name: a.name, description: a.description ?? "", source: "Built in" })),
    ...shared.map((a) => ({ id: a.id, name: a.name, description: a.description ?? "", source: "Shared" })),
    ...remote.map((a) => ({ id: a.id, name: a.name, description: a.description ?? "", source: "Remote" })),
  ];
  return all;
}
