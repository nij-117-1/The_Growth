"use server";

/**
 * A user's own personal agents. Every action works only on the signed-in user's,
 * so no administrator is needed: nobody else can see or run them.
 */
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { deleteOwnedThread, listOwnedThreads } from "../lib/chat-threads";
import {
  createPersonal,
  duplicatePersonal,
  MAX_PERSONAL_AGENTS,
  normalizeGeneratedAgent,
  PERSONAL_LIMITS,
  PERSONAL_PREFIX,
  updatePersonal,
  validatePersonalDraft,
  type PersonalDraft,
} from "../lib/personal-model";
import { findPersonal, updatePersonalState } from "../lib/personal-store";
import { PERSONA_WRITER_INSTRUCTIONS, PERSONA_WRITER_TEMPERATURE, PERSONA_WRITER_TOOL, personaWriterSchema } from "../lib/personal-writer";

type Result = { ok: true } | { ok: false; error: string };

async function currentUser() {
  return (await validateIdentity()).username;
}

function refresh() {
  revalidatePath("/agent-builder/setup");
  revalidatePath("/chat/agents");
}

/** Runs a change and returns failures as plain messages. */
async function attempt(task: () => Promise<void>): Promise<Result> {
  try {
    await task();
    refresh();
    return { ok: true };
  } catch (error) {
    console.error("Could not change a personal agent", error);
    const plain = error instanceof Error && !("code" in error) && !error.message.includes("/");
    return { ok: false, error: plain ? error.message : "Could not save. Try again." };
  }
}

/** Creates an agent (no id) or updates one. */
export async function savePersonalAgent(
  id: string | null,
  draft: PersonalDraft,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const username = await currentUser();
  const savedId = id ?? `${PERSONAL_PREFIX}${randomUUID()}`;
  const result = await attempt(async () => {
    const problem = validatePersonalDraft(draft);
    if (problem) throw new Error(problem);
    const now = new Date().toISOString();
    await updatePersonalState(username, (current) => {
      if (id === null) {
        if (current.agents.length >= MAX_PERSONAL_AGENTS) throw new Error(`You can have up to ${MAX_PERSONAL_AGENTS} agents of your own.`);
        return { ...current, agents: [...current.agents, createPersonal(draft, savedId, now)] };
      }
      if (!current.agents.some((agent) => agent.id === id)) throw new Error("This agent no longer exists.");
      return { ...current, agents: current.agents.map((agent) => (agent.id === id ? updatePersonal(agent, draft, now) : agent)) };
    });
  });
  return result.ok ? { ok: true, id: savedId } : result;
}

export async function duplicatePersonalAgent(id: string): Promise<Result> {
  const username = await currentUser();
  return attempt(async () => {
    await updatePersonalState(username, (current) => {
      const source = current.agents.find((agent) => agent.id === id);
      if (!source) throw new Error("This agent no longer exists.");
      if (current.agents.length >= MAX_PERSONAL_AGENTS) throw new Error(`You can have up to ${MAX_PERSONAL_AGENTS} agents of your own.`);
      const copy = duplicatePersonal(source, `${PERSONAL_PREFIX}${randomUUID()}`, new Date().toISOString());
      return { ...current, agents: [...current.agents, copy] };
    });
  });
}

/** Deletes the agent and its saved chats. */
export async function deletePersonalAgent(id: string): Promise<Result> {
  const username = await currentUser();
  return attempt(async () => {
    if (!(await findPersonal(username, id))) throw new Error("This agent no longer exists.");
    // Chats first: if this stops half way, the agent is still there to delete again.
    for (const thread of await listOwnedThreads(id, username, { allSkills: true })) await deleteOwnedThread(id, thread.id, username);
    await updatePersonalState(username, (current) => ({
      ...current,
      agents: current.agents.filter((agent) => agent.id !== id),
      defaultAgentId: current.defaultAgentId === id ? "" : current.defaultAgentId,
    }));
  });
}

/** The agent chat opens with. An empty id goes back to the built-in Assistant. */
export async function setDefaultAgent(id: string): Promise<Result> {
  const username = await currentUser();
  return attempt(async () => {
    if (id && !(await findPersonal(username, id))) throw new Error("This agent no longer exists.");
    await updatePersonalState(username, (current) => ({ ...current, defaultAgentId: id }));
  });
}

/** Writes an agent's fields from a short idea. Model settings are left for the user to set. */
export async function generatePersonalDraft(
  idea: string,
): Promise<{ ok: true; data: Pick<PersonalDraft, "name" | "description" | "avatar" | "systemPrompt" | "starters"> } | { ok: false; error: string }> {
  await validateIdentity();
  const text = String(idea).trim().slice(0, PERSONAL_LIMITS.ideaChars);
  if (!text) return { ok: false, error: "Describe the agent first." };
  try {
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: PERSONA_WRITER_INSTRUCTIONS,
      sections: [{ label: "Idea", value: text }],
      schema: personaWriterSchema,
      toolName: PERSONA_WRITER_TOOL.name,
      toolDescription: PERSONA_WRITER_TOOL.description,
      temperature: PERSONA_WRITER_TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    return { ok: true, data: normalizeGeneratedAgent(result.data) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "The agent could not be written. Try again." };
  }
}
