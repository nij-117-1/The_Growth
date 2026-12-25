// src/features/agent-builder/lib/prebuilt-chat-options.ts
/**
 * Prebuilt agents for the chat picker: the ones switched on, plus switched-off
 * ones that still have conversations, so those stay readable. Server only.
 */
import "server-only";
import type { ChatAgentOption } from "../components/chat/chat-workspace";
import { PREBUILT_AGENTS } from "../prebuilt/registry";
import { listOwnedThreads } from "./chat-threads";
import { enabledPrebuiltIds } from "./prebuilt-store";
import { prebuiltConfig } from "./resolve-agent";

export async function loadPrebuiltChatOptions(username: string): Promise<ChatAgentOption[]> {
  const enabled = await enabledPrebuiltIds(username);
  const options = await Promise.all(
    PREBUILT_AGENTS.map(async (agent): Promise<ChatAgentOption | null> => {
      const on = enabled.has(agent.id);
      if (!on && (await listOwnedThreads(agent.id, username)).length === 0) return null;
      const { model } = await prebuiltConfig(agent, username);
      return {
        id: agent.id,
        name: agent.name,
        description: agent.description,
        starters: agent.starters,
        settings: agent.settings,
        followUps: agent.followUps,
        keyConcepts: agent.keyConcepts,
        math: agent.math,
        memoryEnabled: agent.memory ?? false,
        model: model || "No model set",
        kind: "agent",
        prebuilt: true,
        disabled: !on,
      };
    }),
  );
  return options.filter((option) => option !== null);
}
