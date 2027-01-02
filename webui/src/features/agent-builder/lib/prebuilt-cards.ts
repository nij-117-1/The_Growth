// src/features/agent-builder/lib/prebuilt-cards.ts
/** The prebuilt agents as the setup page shows them to one user. Server only. */
import "server-only";
import type { PrebuiltCard } from "../components/prebuilt-agents";
import { STANDING_RULES } from "../prebuilt/standing";
import { ALWAYS_ON_IDS } from "../prebuilt/types";
import { CARD_INFO, isCardTool } from "./cards";
import { userAgentDefinitions } from "./definitions";
import { readChoices } from "./memory-store";
import { abilitiesFor } from "./memory-text";
import { enabledPrebuiltIds, prebuiltSettings } from "./prebuilt-store";
import { agentForm } from "./start-form";
import { isReplaced } from "./replaced-agents";

export async function loadPrebuiltCards(username: string): Promise<PrebuiltCard[]> {
  const [enabled, choices] = await Promise.all([enabledPrebuiltIds(username), readChoices(username)]);
  const listed = (await userAgentDefinitions(username)).filter((agent) => !isReplaced(agent.id));
  return Promise.all(listed.map(async (agent) => {
    const own = await prebuiltSettings(username, agent.id);
    // Building the tools does no I/O. Each one is listed with whether it asks first.
    const tools = Object.entries(agent.tools?.({ username }) ?? {}).map(([name, tool]) => ({
      name,
      description: tool.description ?? "",
      asksFirst: Boolean(tool.requireApproval),
    }));
    // The user's own memory switch wins over the agent's default.
    const memory = abilitiesFor({ owner: username, memoryEnabled: agent.memory ?? false }, choices[agent.id]).on.memory;
    return {
      id: agent.id,
      name: agent.name,
      description: agent.description,
      category: agent.category,
      enabled: enabled.has(agent.id),
      alwaysOn: ALWAYS_ON_IDS.includes(agent.id),
      writes: tools.some((tool) => tool.asksFirst),
      instructions: own.instructions || agent.instructions,
      customPrompt: Boolean(own.instructions),
      customModel: Boolean(own.profileId),
      standingRules: [...STANDING_RULES],
      memory,
      keyConcepts: agent.keyConcepts ?? false,
      tools,
      features: {
        // Canvas is the default for new chats. Each chat can still switch it.
        canvas: agent.canvas ?? false,
        diagram: agent.diagram ?? false,
        memory,
        cards: tools.flatMap((tool) => (isCardTool(tool.name) ? [CARD_INFO[tool.name].label] : [])),
        startForm: agentForm(agent).length > 0,
        chatSettings: (agent.settings?.length ?? 0) > 0,
        followUps: (agent.followUps?.length ?? 0) > 0,
        keyConcepts: agent.keyConcepts ?? false,
      },
    };
  }));
}
