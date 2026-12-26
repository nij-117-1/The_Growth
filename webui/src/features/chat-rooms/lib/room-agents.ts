/**
 * Which agents can join a room, and the model each one speaks with. Covers saved
 * agents (that the admin marked as room-eligible), the user's own personal agents
 * (marked the same way), and the starter personas. Server only.
 */
import "server-only";
import { listAgents } from "@/features/agent-builder/lib/agent-store";
import { personalState } from "@/features/agent-builder/lib/personal-store";
import { PERSONAL_PREFIX } from "@/features/agent-builder/lib/personal-model";
import { resolveProfile } from "@/features/ai/lib/llm";
import { revealApiKey } from "@/features/ai/lib/store";
import { STARTER_PERSONAS, findStarterPersona } from "./starter-personas";

const DEFAULT_BASE_URL = "https://api.openai.com/v1";
/** The chat page's model choice, the same one one-to-one chat uses. */
const CHAT_PAGE_KEY = "/chat";

export interface RoomAgentOption {
  id: string;
  name: string;
  avatar: string;
  /** What the agent is for, shown in the picker. */
  about: string;
  kind: "agent" | "persona" | "starter";
}

export interface RoomSpeaker {
  id: string;
  name: string;
  avatar: string;
  about: string;
  instructions: string;
  baseUrl: string;
  model: string;
  apiKey: string;
}

/** Agents the user may add to a room: eligible saved agents, their own eligible agents, and the starters. */
export async function roomAgentOptions(username: string): Promise<RoomAgentOption[]> {
  const [agents, personal] = await Promise.all([listAgents(), personalState(username)]);
  const saved: RoomAgentOption[] = agents
    .filter((agent) => agent.chatRoomEligible || agent.persona)
    .filter((agent) => agent.model && agent.apiKey)
    .map((agent) => ({ id: agent.id, name: agent.name, avatar: "🤖", about: agent.description, kind: agent.persona ? "persona" : "agent" }));
  const own: RoomAgentOption[] = personal.agents
    .filter((agent) => agent.chatRoomEligible || agent.persona)
    .map((agent) => ({ id: agent.id, name: agent.name, avatar: agent.avatar, about: agent.description, kind: agent.persona ? "persona" : "agent" }));
  const starters: RoomAgentOption[] = STARTER_PERSONAS.map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, about: p.about, kind: "starter" }));
  return [...starters, ...own, ...saved].sort((a, b) => a.name.localeCompare(b.name));
}

/** Everything a turn needs for one participant, or null when it is no longer available. */
export async function roomSpeaker(username: string, id: string): Promise<RoomSpeaker | null> {
  const starter = findStarterPersona(id);
  if (starter) {
    const profile = await resolveProfile(username, CHAT_PAGE_KEY, "complex");
    return speakerFrom(starter, profile, profile?.modelName ?? "", profile?.baseUrl ?? "", profile ? revealApiKey(profile).trim() : "");
  }

  if (id.startsWith(PERSONAL_PREFIX)) {
    const agent = (await personalState(username)).agents.find((a) => a.id === id && (a.chatRoomEligible || a.persona));
    if (!agent) return null;
    const profile = await resolveProfile(username, CHAT_PAGE_KEY, "complex");
    const model = agent.model || profile?.modelName || "";
    return speakerFrom(
      { id, name: agent.name, avatar: agent.avatar, about: agent.description, instructions: agent.systemPrompt },
      profile,
      model,
      profile?.baseUrl ?? "",
      profile ? revealApiKey(profile).trim() : "",
    );
  }

  const agent = (await listAgents()).find((a) => a.id === id && (a.chatRoomEligible || a.persona));
  if (!agent || !agent.model || !agent.apiKey) return null;
  return {
    id: agent.id,
    name: agent.name,
    avatar: "🤖",
    about: agent.description,
    instructions: agent.instructions,
    baseUrl: agent.baseUrl || DEFAULT_BASE_URL,
    model: agent.model,
    apiKey: agent.apiKey,
  };
}

/** The model name each participant speaks with, for the room's labels. Names only; keys stay on the server. */
export async function roomModelNames(username: string, ids: string[]): Promise<Record<string, string>> {
  const speakers = await Promise.all(ids.map((id) => roomSpeaker(username, id)));
  return Object.fromEntries(ids.map((id, index) => [id, speakers[index]?.model ?? ""]));
}

/** The model that picks speakers and writes summaries and catch-ups (the light tier). Empty when none is set. Uses no call slot. */
export async function roomHelperModelName(username: string): Promise<string> {
  return (await resolveProfile(username, null, "light"))?.modelName ?? "";
}

function speakerFrom(
  source: { id: string; name: string; avatar: string; about: string; instructions: string },
  profile: { baseUrl?: string } | null,
  model: string,
  baseUrl: string,
  apiKey: string,
): RoomSpeaker | null {
  if (!model || !apiKey) return null;
  return {
    id: source.id,
    name: source.name,
    avatar: source.avatar,
    about: source.about,
    instructions: source.instructions,
    baseUrl: baseUrl.trim() || profile?.baseUrl?.trim() || DEFAULT_BASE_URL,
    model,
    apiKey,
  };
}
