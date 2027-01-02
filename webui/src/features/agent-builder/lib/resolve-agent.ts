// src/features/agent-builder/lib/resolve-agent.ts
/**
 * Finds an agent for chat: a saved one, or a prebuilt or personal one set up for
 * this user with this user's model. Server only.
 */
import "server-only";
import { resolveProfile, resolveProfileById } from "@/features/ai/lib/llm";
import { revealApiKey } from "@/features/ai/lib/store";
import type { PrebuiltAgent } from "../prebuilt/types";
import { getAgent, type AgentConfig } from "./agent-store";
import { toolNote } from "./agent-edits";
import { cardsGuide } from "./custom-cards";
import { findAgentDefinition } from "./definitions";
import type { PersonalAgent } from "./personal-model";
import { findPersonal } from "./personal-store";
import { prebuiltSettings } from "./prebuilt-store";

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
/** The page whose model choice in the navbar prebuilt agents follow. */
const CHAT_PAGE_KEY = "/chat";

/**
 * A prebuilt agent in the shape the runtime runs, with the user's own model and system prompt if they
 * chose them. A chosen profile that no longer exists falls back to the Chat page's. Without any model
 * profile, `model` and `apiKey` are empty.
 */
export async function prebuiltConfig(agent: PrebuiltAgent, username: string): Promise<AgentConfig> {
  const own = await prebuiltSettings(username, agent.id);
  const chosen = own.profileId ? await resolveProfileById(username, own.profileId) : null;
  const profile = chosen ?? (await resolveProfile(username, CHAT_PAGE_KEY, "complex"));
  const baseUrl = profile?.baseUrl.trim() || DEFAULT_BASE_URL;
  const model = profile?.modelName.trim() ?? "";
  return {
    id: agent.id,
    owner: username,
    name: agent.name,
    description: agent.description,
    instructions: [(own.instructions || agent.instructions) + toolNote(own.edits ?? {}), cardsGuide(own.edits?.custom ?? [])].filter(Boolean).join("\n\n"),
    baseUrl,
    model,
    apiKey: profile ? revealApiKey(profile).trim() : "",
    mcpServers: [],
    subAgentIds: [],
    memoryEnabled: agent.memory ?? false,
    canvasEnabled: agent.canvas ?? false,
    diagramEnabled: agent.diagram ?? false,
    cardsEnabled: Boolean(own.edits?.custom?.length),
    cards: own.edits?.custom,
    keyConcepts: agent.keyConcepts,
    skills: [],
    starters: agent.starters,
    startForm: agent.form,
    createdAt: "",
    untraced: agent.untraced,
    // Rebuilds the cached runtime when the user picks or edits a model.
    updatedAt: [agent.version, own.updatedAt, profile?.id, profile?.updatedAt, model, baseUrl].join("|"),
  };
}

/** A user's own agent in the shape the runtime runs: their instructions, and no tools that reach outside the app. */
export async function personalConfig(agent: PersonalAgent, username: string): Promise<AgentConfig> {
  const profile = await resolveProfile(username, CHAT_PAGE_KEY, "complex");
  const baseUrl = profile?.baseUrl.trim() || DEFAULT_BASE_URL;
  const model = profile ? agent.model || profile.modelName.trim() : "";
  return {
    id: agent.id,
    owner: username,
    personal: { temperature: agent.temperature, topP: agent.topP, maxTokens: agent.maxTokens },
    untraced: true,
    name: agent.name,
    description: agent.description,
    instructions: agent.systemPrompt,
    baseUrl,
    model,
    apiKey: profile ? revealApiKey(profile).trim() : "",
    mcpServers: [],
    subAgentIds: [],
    memoryEnabled: agent.memory ?? false,
    profileEnabled: agent.profile ?? false,
    dashboardEnabled: agent.dashboard ?? false,
    canvasEnabled: agent.canvas ?? false,
    diagramEnabled: agent.diagram ?? false,
    builtInCards: agent.builtInCards,
    cardsEnabled: Boolean(agent.cards?.length),
    cards: agent.cards,
    keyConcepts: agent.keyConcepts,
    skills: [],
    starters: agent.starters,
    startForm: agent.startForm,
    createdAt: agent.createdAt,
    updatedAt: [agent.updatedAt, profile?.id, profile?.updatedAt, model, baseUrl].join("|"),
  };
}

export async function resolveAgent(id: string, username: string): Promise<AgentConfig | undefined> {
  const prebuilt = await findAgentDefinition(id, username);
  if (prebuilt) return prebuiltConfig(prebuilt, username);
  const personal = await findPersonal(username, id);
  return personal ? personalConfig(personal, username) : getAgent(id);
}
