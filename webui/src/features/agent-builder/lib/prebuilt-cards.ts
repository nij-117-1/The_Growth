// src/features/agent-builder/lib/prebuilt-cards.ts
/** The prebuilt agents as the setup page shows them to one user. Server only. */
import "server-only";
import type { PrebuiltCard } from "../components/prebuilt-agents";
import { STANDING_RULES } from "../prebuilt/standing";
import { ALWAYS_ON_IDS } from "../prebuilt/types";
import { userAgentDefinitions } from "./definitions";
import { enabledPrebuiltIds } from "./prebuilt-store";

export async function loadPrebuiltCards(username: string): Promise<PrebuiltCard[]> {
  const enabled = await enabledPrebuiltIds(username);
  return (await userAgentDefinitions(username)).map((agent) => {
    // Building the tools does no I/O. Each one is listed with whether it asks first.
    const tools = Object.entries(agent.tools?.({ username }) ?? {}).map(([name, tool]) => ({
      name,
      description: tool.description ?? "",
      asksFirst: Boolean(tool.requireApproval),
    }));
    return {
      id: agent.id,
      name: agent.name,
      description: agent.description,
      category: agent.category,
      enabled: enabled.has(agent.id),
      alwaysOn: ALWAYS_ON_IDS.includes(agent.id),
      writes: tools.some((tool) => tool.asksFirst),
      instructions: agent.instructions,
      standingRules: [...STANDING_RULES],
      memory: agent.memory ?? false,
      keyConcepts: agent.keyConcepts ?? false,
      tools,
    };
  });
}
