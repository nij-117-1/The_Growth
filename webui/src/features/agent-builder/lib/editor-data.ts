/** Everything the agent editor page needs besides the agent itself. Server only. */
import "server-only";
import { listAiProfiles } from "@/features/ai/actions/profiles";
import { listAgents } from "./agent-store";
import { prompts } from "./prompt-studio";
import { skills } from "./skill-studio";
import { latestVersion } from "./studio-config";

export async function loadModelChoices() {
  const result = await listAiProfiles();
  if (!result.ok) return { profiles: [], defaultId: null, sharedConfigured: false };
  const { profiles, defaultId, sharedConfigured } = result.data;
  return { profiles, defaultId, sharedConfigured };
}

export async function loadEditorData(agentId?: string) {
  const [models, agents, promptItems, skillItems] = await Promise.all([
    loadModelChoices(),
    listAgents(),
    prompts.list(),
    skills.list(),
  ]);
  return {
    models,
    candidates: agents
      .filter((agent) => agent.id !== agentId)
      .map(({ id, name, description }) => ({ id, name, description })),
    prompts: promptItems.map((item) => {
      const { name = "", description = "", content = "" } = latestVersion(item).body;
      return { id: item.id, name, description, content };
    }),
    skillLibrary: skillItems.map((item) => {
      const { name = "", description = "", instructions = "" } = latestVersion(item).body;
      return { id: item.id, name, description, instructions };
    }),
  };
}
