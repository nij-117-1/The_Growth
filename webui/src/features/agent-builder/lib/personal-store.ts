// src/features/agent-builder/lib/personal-store.ts
/** Each user's personal agents and which agent opens by default. Server only. */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizePersonalAgents, PERSONAL_PREFIX, type PersonalAgent } from "./personal-model";

const NAMESPACE = "agent-builder.personal";

export interface PersonalState {
  agents: PersonalAgent[];
  /** The agent chat opens with. Empty means the built-in Assistant. */
  defaultAgentId: string;
  /** Old personas and their chats have been brought over. */
  imported: boolean;
}

function read(raw: Partial<PersonalState>): PersonalState {
  return {
    agents: normalizePersonalAgents(raw.agents),
    defaultAgentId: typeof raw.defaultAgentId === "string" ? raw.defaultAgentId : "",
    imported: raw.imported === true,
  };
}

export async function personalState(username: string): Promise<PersonalState> {
  return read(await readUserData<Partial<PersonalState>>(username, NAMESPACE, {}));
}

export async function updatePersonalState(username: string, change: (current: PersonalState) => PersonalState): Promise<void> {
  await updateUserData<Partial<PersonalState>>(username, NAMESPACE, {}, (raw) => change(read(raw)));
}

/** One of this user's personal agents. Another user's id is never found. */
export async function findPersonal(username: string, id: string): Promise<PersonalAgent | undefined> {
  if (!id.startsWith(PERSONAL_PREFIX)) return undefined;
  return (await personalState(username)).agents.find((agent) => agent.id === id);
}
