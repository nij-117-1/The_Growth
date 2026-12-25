// src/features/agent-builder/lib/personal-import.ts
/**
 * Turns a user's old chat personas and their conversations into personal agents,
 * once. The old files are only read, never changed or removed. Server only.
 */
import "server-only";
import { readUserData } from "@/features/user-data/lib/user-data-store";
import { replyKey } from "./chat-extras";
import { normalizePersonalAgents, OLD_SEED_PROMPT, PERSONAL_PREFIX, type PersonalAgent } from "./personal-model";
import { personalState, updatePersonalState } from "./personal-store";
import { importThread } from "./thread-import";

interface OldState {
  personas?: unknown;
  settings?: { defaultPersonaId?: unknown; autoSpeak?: unknown };
  threads?: { id?: unknown; personaId?: unknown; title?: unknown; createdAt?: unknown; updatedAt?: unknown }[];
}

const running = new Map<string, Promise<void>>();

function date(value: unknown, fallback: number): Date {
  const time = typeof value === "string" ? Date.parse(value) : Number.NaN;
  return new Date(Number.isNaN(time) ? fallback : time);
}

/** Messages that hold a reply or a question. Failed and empty ones are left behind. */
async function oldMessages(username: string, threadId: string, start: number) {
  const raw = await readUserData<unknown>(username, `chatbot-${threadId}`, []);
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item, index) => {
    const { role, content, status, createdAt } = (item ?? {}) as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || status === "error") return [];
    if (typeof content !== "string" || !content.trim()) return [];
    return [{ role: role as "user" | "assistant", text: content, createdAt: date(createdAt, start + index) }];
  });
}

async function run(username: string) {
  if ((await personalState(username)).imported) return;
  const old = await readUserData<OldState>(username, "chatbot", {});
  const threads = (Array.isArray(old.threads) ? old.threads : []).filter(
    (thread) => typeof thread?.id === "string" && /^[A-Za-z0-9_-]{1,50}$/.test(thread.id),
  );
  const used = new Set(threads.map((thread) => thread.personaId));
  const autoSpeak = old.settings?.autoSpeak === true;

  const kept = normalizePersonalAgents(old.personas)
    // The untouched starter persona with no chats adds nothing beside the Assistant.
    .filter((persona) => used.has(persona.id) || persona.systemPrompt !== OLD_SEED_PROMPT || persona.name !== "General Assistant");
  const idOf = new Map(kept.map((persona) => [persona.id, `${PERSONAL_PREFIX}${persona.id}`]));
  const agents: PersonalAgent[] = kept.map((persona) => ({ ...persona, id: idOf.get(persona.id)!, autoSpeak }));

  for (const thread of threads) {
    const agentId = idOf.get(String(thread.personaId));
    if (!agentId) continue;
    const createdAt = date(thread.createdAt, 0);
    await importThread({
      // The user is part of the id because thread ids are shared by everyone.
      threadId: `persona-${replyKey(username)}-${String(thread.id)}`,
      agentId,
      username,
      title: typeof thread.title === "string" ? thread.title : "New conversation",
      createdAt,
      updatedAt: date(thread.updatedAt, createdAt.getTime()),
      messages: await oldMessages(username, String(thread.id), createdAt.getTime()),
    });
  }

  const chosen = idOf.get(String(old.settings?.defaultPersonaId)) ?? "";
  await updatePersonalState(username, (current) => ({
    agents: [...current.agents, ...agents.filter((agent) => !current.agents.some((known) => known.id === agent.id))],
    defaultAgentId: current.defaultAgentId || chosen,
    // Only now, so a failure is tried again. Deleted agents and chats then stay deleted.
    imported: true,
  }));
}

/** Never throws: a failed import must not stop the page. It is tried again next time. */
export function importPersonas(username: string): Promise<void> {
  let task = running.get(username);
  if (!task) {
    task = run(username)
      .catch((error) => console.error("Could not import chat personas", error))
      .finally(() => running.delete(username));
    running.set(username, task);
  }
  return task;
}
