/** Turns the form's model choice into the model fields an agent runs with. Server only. */
import "server-only";
import { resolveProfileById } from "@/features/ai/lib/llm";
import { revealApiKey } from "@/features/ai/lib/store";
import type { AgentConfig, AgentInput } from "./agent-store";
import { KEEP_CURRENT_MODEL } from "./model-choice";

const DEFAULT_BASE_URL = "https://api.openai.com/v1";

/** Fields that come from the agent's model profile, not from the form itself. */
export type ModelFields = Pick<AgentInput, "baseUrl" | "model" | "apiKey" | "profileId" | "profileUpdatedAt">;

/**
 * A chosen profile is copied into the agent (model, base URL, and key), so the agent keeps
 * working for every user who chats with it. When editing with no new profile, the agent's
 * current model stays as it is and `apiKey` is empty, which means "keep the saved key".
 */
export async function resolveModelFields(
  username: string,
  profileId: string,
  current: AgentConfig | undefined,
): Promise<ModelFields | string> {
  if (!profileId || (current && profileId === KEEP_CURRENT_MODEL)) {
    if (!current) return "Choose a model profile.";
    return {
      baseUrl: current.baseUrl,
      model: current.model,
      apiKey: "",
      profileId: current.profileId,
      profileUpdatedAt: current.profileUpdatedAt,
    };
  }
  const profile = await resolveProfileById(username, profileId);
  if (!profile) return "That model profile no longer exists. Pick another one.";
  if (!profile.modelName.trim()) return "The chosen model profile has no model name. Edit it in AI Settings.";
  const apiKey = revealApiKey(profile).trim();
  if (!apiKey) return "The chosen model profile has no API key. Add one in AI Settings.";
  return {
    baseUrl: profile.baseUrl.trim() || DEFAULT_BASE_URL,
    model: profile.modelName.trim(),
    apiKey,
    profileId: profile.id,
    profileUpdatedAt: profile.updatedAt ?? undefined,
  };
}
