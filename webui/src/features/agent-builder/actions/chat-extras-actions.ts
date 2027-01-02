"use server";

/** Per-chat settings and key concepts, for the signed-in user's own conversations. */
import { toAISdkMessages } from "@mastra/ai-sdk/ui";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { memoryResourceId } from "../lib/agent-store";
import { messageText } from "../lib/chat-export";
import { cleanSettings, readConcepts, readSettings, replyKey, type KeyConcept } from "../lib/chat-extras";
import { findOwnedThread, saveThreadConcepts, saveThreadSettings } from "../lib/chat-threads";
import { findAgentDefinition } from "../lib/definitions";
import { extractKeyConcepts } from "../lib/key-concepts";
import { getThreadMemory } from "../lib/mastra-runtime";
import { resolveAgent } from "../lib/resolve-agent";
import { chatFields } from "../lib/start-form";
import { QUESTIONS_MODE } from "../prebuilt/agents/learning/tutor";

export async function saveChatSettings(
  agentId: string,
  threadId: string,
  values: Record<string, string>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  const config = await resolveAgent(agentId, username);
  const fields = chatFields((await findAgentDefinition(agentId, username))?.settings, config?.startForm);
  if (!fields) return { ok: false, error: "This agent has no chat settings." };
  if (!(await findOwnedThread(agentId, threadId, username))) return { ok: false, error: "This conversation no longer exists." };
  try {
    await saveThreadSettings(threadId, cleanSettings(fields, values));
    return { ok: true };
  } catch (error) {
    console.error("Could not save chat settings", error);
    return { ok: false, error: "Could not save. Try again." };
  }
}

/** Finds the key concepts of one reply, once, and saves them with the conversation. */
export async function makeKeyConcepts(
  agentId: string,
  threadId: string,
  messageId: string,
): Promise<{ ok: true; concepts: KeyConcept[] } | { ok: false }> {
  const { username } = await validateIdentity();
  if (!(await findAgentDefinition(agentId, username))?.keyConcepts) return { ok: false };
  const thread = await findOwnedThread(agentId, threadId, username);
  const config = await resolveAgent(agentId, username);
  if (!thread || !config) return { ok: false };
  // A list of key concepts would hand over the answer the questions are leading to.
  if (readSettings(thread.metadata).mode === QUESTIONS_MODE) return { ok: true, concepts: [] };

  try {
    const { messages } = await getThreadMemory().recall({ threadId, resourceId: memoryResourceId(agentId, username), perPage: false });
    const history = toAISdkMessages(messages, { version: "v7" });
    const index = history.findIndex((message) => message.id === messageId && message.role === "assistant");
    const reply = index >= 0 ? messageText(history[index]).trim() : "";
    if (!reply) return { ok: true, concepts: [] };

    const key = replyKey(reply);
    const known = readConcepts(thread.metadata)[key];
    if (known) return { ok: true, concepts: known };

    const question = history.slice(0, index).findLast((message) => message.role === "user");
    const concepts = await extractKeyConcepts(config, question ? messageText(question) : "", reply);
    await saveThreadConcepts(threadId, key, concepts);
    return { ok: true, concepts };
  } catch (error) {
    console.error("Could not list key concepts", error);
    return { ok: false };
  }
}
