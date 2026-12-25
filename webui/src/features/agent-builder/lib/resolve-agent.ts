// src/features/agent-builder/lib/resolve-agent.ts
/**
 * Finds an agent for chat: a saved one, or a prebuilt one set up for this user
 * with this user's model. Server only.
 */
import "server-only";
import { resolveProfile } from "@/features/ai/lib/llm";
import { revealApiKey } from "@/features/ai/lib/store";
import { findPrebuilt } from "../prebuilt/registry";
import type { PrebuiltAgent } from "../prebuilt/types";
import { getAgent, type AgentConfig } from "./agent-store";

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
/** The page whose model choice in the navbar prebuilt agents follow. */
const CHAT_PAGE_KEY = "/chat";

/** A prebuilt agent in the shape the runtime runs. Without a model profile, `model` and `apiKey` are empty. */
export async function prebuiltConfig(agent: PrebuiltAgent, username: string): Promise<AgentConfig> {
  const profile = await resolveProfile(username, CHAT_PAGE_KEY, "complex");
  const baseUrl = profile?.baseUrl.trim() || DEFAULT_BASE_URL;
  const model = profile?.modelName.trim() ?? "";
  return {
    id: agent.id,
    owner: username,
    name: agent.name,
    description: agent.description,
    instructions: agent.instructions,
    baseUrl,
    model,
    apiKey: profile ? revealApiKey(profile).trim() : "",
    mcpServers: [],
    subAgentIds: [],
    memoryEnabled: agent.memory ?? false,
    skills: [],
    starters: agent.starters,
    createdAt: "",
    // Rebuilds the cached runtime when the user picks or edits a model.
    updatedAt: [profile?.id, profile?.updatedAt, model, baseUrl].join("|"),
  };
}

export async function resolveAgent(id: string, username: string): Promise<AgentConfig | undefined> {
  const prebuilt = findPrebuilt(id);
  return prebuilt ? prebuiltConfig(prebuilt, username) : getAgent(id);
}
