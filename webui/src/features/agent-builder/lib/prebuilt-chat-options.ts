// src/features/agent-builder/lib/prebuilt-chat-options.ts
/**
 * The user's agents for the chat picker: their own, the prebuilt ones switched on,
 * and switched-off ones that still have conversations, so those stay readable. Server only.
 */
import "server-only";
import type { ChatAgentOption } from "../components/chat/chat-workspace";
import { NO_MODEL_LABEL } from "../components/chat/chat-model";
import { listOwnedThreads } from "./chat-threads";
import { userAgentDefinitions } from "./definitions";
import { coachSubjectId } from "./coach-id";
import { agentsInSkill } from "./skill-scope-store";
import { DEFAULT_AGENT_ID } from "../prebuilt/types";
import { agentForm, chatFields } from "./start-form";
import { personalState } from "./personal-store";
import { REPLACED_AGENTS } from "./replaced-agents";
import { enabledPrebuiltIds } from "./prebuilt-store";
import { personalConfig, prebuiltConfig } from "./resolve-agent";

export async function loadPrebuiltChatOptions(username: string): Promise<ChatAgentOption[]> {
  const enabled = await enabledPrebuiltIds(username);
  const inSkill = await agentsInSkill(username);
  const options = await Promise.all(
    (await userAgentDefinitions(username)).map(async (agent): Promise<ChatAgentOption | null> => {
      const here = inSkill(agent.id);
      // Another skill's coach is not listed at all.
      if (!here && coachSubjectId(agent.id)) return null;
      const on = enabled.has(agent.id) && here;
      if (!on && (await listOwnedThreads(agent.id, username)).length === 0) return null;
      const { model } = await prebuiltConfig(agent, username);
      return {
        id: agent.id,
        name: agent.name,
        description: agent.description,
        starters: agent.starters,
        settings: chatFields(agent.settings, agent.form),
        startForm: agentForm(agent),
        followUps: agent.followUps,
        keyConcepts: agent.keyConcepts,
        math: agent.math,
        memoryEnabled: agent.memory ?? false,
        model: model || NO_MODEL_LABEL,
        kind: "agent",
        prebuilt: true,
        disabled: !on,
        replacedBy: REPLACED_AGENTS[agent.id],
      };
    }),
  );
  return options.filter((option) => option !== null);
}

/** The user's own agents for the chat picker. */
export async function loadPersonalChatOptions(username: string): Promise<{ options: ChatAgentOption[]; defaultAgentId: string }> {
  const { agents, defaultAgentId } = await personalState(username);
  const options = await Promise.all(
    agents.map(async (agent): Promise<ChatAgentOption> => {
      const { model } = await personalConfig(agent, username);
      return {
        id: agent.id,
        name: `${agent.avatar} ${agent.name}`,
        description: agent.description,
        starters: agent.starters,
        startForm: agent.startForm,
        settings: chatFields(undefined, agent.startForm),
        memoryEnabled: agent.memory ?? false,
        model: model || NO_MODEL_LABEL,
        kind: "agent",
        personal: true,
        followUps: agent.followUps?.length ? agent.followUps : undefined,
        keyConcepts: agent.keyConcepts,
        persona: agent.persona === true,
        autoSpeak: agent.autoSpeak,
      };
    }),
  );
  return { options, defaultAgentId: defaultAgentId || DEFAULT_AGENT_ID };
}
