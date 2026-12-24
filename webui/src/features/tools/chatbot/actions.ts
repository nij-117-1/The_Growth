"use server";

// src/features/tools/chatbot/actions.ts
/**
 * Server actions for the chatbot. The OpenAI SDK runs here only; the browser never sees an API key.
 * Replies are returned whole (not streamed): streaming would need a route handler.
 */
import { AiNotConfiguredError, getCurrentIdentity, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  PERSONA_LIMITS,
  draftFromPersona,
  normalizeGeneratedPersona,
  normalizePersonas,
  seedPersona,
  validatePersonaDraft,
} from "./lib/persona-model";
import {
  PERSONA_WRITER_INSTRUCTIONS,
  PERSONA_WRITER_TEMPERATURE,
  PERSONA_WRITER_TOOL,
  personaWriterSchema,
} from "./lib/persona-signature";
import { MESSAGE_CHARS, buildRequestMessages, modelConfigFor, toChatMessages } from "./lib/request";
import { loadMessages, loadState, saveMessages, updateState, clearMessages } from "./lib/store";
import { replyOutcome } from "./lib/reply-outcome";
import { makeId } from "./lib/ids";
import { validateHistoryLimit, normalizeChatbotSettings } from "./lib/settings-model";
import { createMessage, createThread, sortThreads, titleFrom } from "./lib/thread-model";
import type { ActionResult, ChatMessage, ChatbotSettings, ChatbotState, ChatThread, Persona, PersonaDraft, TurnResult } from "./types";

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

function errorText(cause: unknown, fallback: string): string {
  if (cause instanceof AiNotConfiguredError) return cause.message;
  return cause instanceof Error ? cause.message : fallback;
}

async function currentUsername(): Promise<string> {
  return (await getCurrentIdentity()).username;
}

/** Calls the model with the persona's settings. Returns the reply text or throws. */
async function askModel(persona: Persona, historyLimit: number, history: ChatMessage[]): Promise<string> {
  const { client, modelName } = await getLlmForCurrentUser();
  const turns = buildRequestMessages(history, historyLimit);
  const config = modelConfigFor(persona);
  const response = await client.chat.completions.create({
    model: config.model ?? modelName,
    messages: toChatMessages(persona.systemPrompt, turns),
    temperature: config.temperature,
    top_p: config.top_p,
    ...(config.max_tokens !== undefined ? { max_tokens: config.max_tokens } : {}),
  });
  return response.choices[0]?.message?.content ?? "";
}

export async function loadChatbotState(): Promise<ActionResult<ChatbotState>> {
  try {
    const username = await currentUsername();
    let state = await loadState(username);
    if (state.personas.length === 0) {
      const seeded = seedPersona(makeId("persona"), new Date().toISOString());
      await updateState(username, (current) => ({ ...current, personas: [seeded] }));
      state = { ...state, personas: [seeded] };
    }
    return { ok: true, data: { ...state, threads: sortThreads(state.threads) } };
  } catch (cause) {
    return fail(errorText(cause, "Saved chatbot data could not be read."));
  }
}

export async function savePersonaList(personas: Persona[]): Promise<ActionResult<Persona[]>> {
  try {
    const username = await currentUsername();
    const clean = normalizePersonas(personas);
    if (clean.length === 0) return fail("Keep at least one persona.");
    for (const persona of clean) {
      const problem = validatePersonaDraft(draftFromPersona(persona));
      if (problem) return fail(`${persona.name || "Persona"}: ${problem}`);
    }
    // Removing a persona also removes its chats and their messages, as the delete prompt says.
    const keptIds = new Set(clean.map((persona) => persona.id));
    const before = await loadState(username);
    const removedThreadIds = before.threads.filter((thread) => !keptIds.has(thread.personaId)).map((thread) => thread.id);
    await updateState(username, (current) => ({
      ...current,
      personas: clean,
      threads: current.threads.filter((thread) => keptIds.has(thread.personaId)),
    }));
    for (const threadId of removedThreadIds) await clearMessages(username, threadId);
    return { ok: true, data: clean };
  } catch (cause) {
    return fail(errorText(cause, "The persona could not be saved."));
  }
}

export async function saveChatbotSettings(settings: ChatbotSettings): Promise<ActionResult<ChatbotSettings>> {
  const problem = validateHistoryLimit(settings.historyLimit);
  if (problem) return fail(problem);
  try {
    const username = await currentUsername();
    const clean = normalizeChatbotSettings(settings);
    await updateState(username, (current) => ({ ...current, settings: clean }));
    return { ok: true, data: clean };
  } catch (cause) {
    return fail(errorText(cause, "Settings could not be saved."));
  }
}

export async function loadThreadMessages(threadId: string): Promise<ActionResult<ChatMessage[]>> {
  try {
    const username = await currentUsername();
    return { ok: true, data: await loadMessages(username, threadId) };
  } catch (cause) {
    return fail(errorText(cause, "That chat could not be opened."));
  }
}

export async function deleteChat(threadId: string): Promise<ActionResult<void>> {
  try {
    const username = await currentUsername();
    await updateState(username, (current) => ({ ...current, threads: current.threads.filter((t) => t.id !== threadId) }));
    await clearMessages(username, threadId);
    return { ok: true, data: undefined };
  } catch (cause) {
    return fail(errorText(cause, "That chat could not be deleted."));
  }
}

/**
 * Saves the user's message, asks the model, and saves the reply. A failed reply is saved too,
 * so the question is kept and the user can see what went wrong.
 */
export async function sendChatMessage(input: { threadId: string | null; personaId: string; text: string }): Promise<ActionResult<TurnResult>> {
  const text = input.text.trim();
  if (!text) return fail("Type a message first.");
  if (text.length > MESSAGE_CHARS) return fail(`Keep messages under ${MESSAGE_CHARS} characters.`);
  try {
    const username = await currentUsername();
    const state = await loadState(username);
    const persona = state.personas.find((item) => item.id === input.personaId);
    if (!persona) return fail("That persona no longer exists.");

    const now = new Date().toISOString();
    let thread: ChatThread;
    let history: ChatMessage[] = [];
    if (input.threadId) {
      const existing = state.threads.find((item) => item.id === input.threadId && item.personaId === persona.id);
      if (!existing) return fail("That chat no longer exists.");
      thread = existing;
      history = await loadMessages(username, thread.id);
    } else {
      thread = createThread(persona.id, titleFrom(text), now);
    }

    const userMessage = createMessage("user", text, "done", now);
    const withQuestion = [...history, userMessage];
    await saveMessages(username, thread.id, withQuestion);

    const outcome = await replyFor(persona, state.settings.historyLimit, withQuestion);
    const assistant = createMessage("assistant", outcome.content, outcome.status, new Date().toISOString(), outcome.error);
    const messages = [...withQuestion, assistant];
    await saveMessages(username, thread.id, messages);

    const savedThread = { ...thread, updatedAt: assistant.createdAt };
    await updateState(username, (current) => ({
      ...current,
      threads: sortThreads([savedThread, ...current.threads.filter((t) => t.id !== savedThread.id)]),
    }));
    return { ok: true, data: { thread: savedThread, messages } };
  } catch (cause) {
    return fail(errorText(cause, "The message could not be sent."));
  }
}

/**
 * Replaces the last assistant reply with a new one, or answers a question that never got a reply.
 * A finished reply is only replaced by another finished one, so a failed retry cannot lose it.
 */
export async function regenerateReply(threadId: string): Promise<ActionResult<TurnResult>> {
  try {
    const username = await currentUsername();
    const state = await loadState(username);
    const thread = state.threads.find((item) => item.id === threadId);
    if (!thread) return fail("That chat no longer exists.");
    const persona = state.personas.find((item) => item.id === thread.personaId);
    if (!persona) return fail("That persona no longer exists.");

    const list = await loadMessages(username, threadId);
    const last = list[list.length - 1];
    const previous = last?.role === "assistant" ? last : null;
    const history = previous ? list.slice(0, -1) : list;
    if (history[history.length - 1]?.role !== "user") return fail("There is no reply to regenerate.");

    const outcome = await replyFor(persona, state.settings.historyLimit, history);
    if (outcome.status === "error" && previous?.status === "done") {
      return fail(`${outcome.error} Your earlier reply was kept.`);
    }
    const assistant = createMessage("assistant", outcome.content, outcome.status, new Date().toISOString(), outcome.error);
    const messages = [...history, assistant];
    await saveMessages(username, threadId, messages);
    return { ok: true, data: { thread, messages } };
  } catch (cause) {
    return fail(errorText(cause, "The reply could not be regenerated."));
  }
}

async function replyFor(persona: Persona, historyLimit: number, history: ChatMessage[]) {
  try {
    const reply = await askModel(persona, historyLimit, history);
    return replyOutcome(reply, null);
  } catch (cause) {
    return replyOutcome("", cause instanceof Error ? cause.message : "The reply failed. Try again.");
  }
}

/** Writes a persona's fields from a short idea. Model settings are left for the user to set. */
export async function generatePersonaDraft(idea: string): Promise<ActionResult<Omit<PersonaDraft, "model" | "temperature" | "topP" | "maxTokens">>> {
  const text = idea.trim().slice(0, PERSONA_LIMITS.ideaChars);
  if (!text) return fail("Describe the persona first.");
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
    if (!result.ok) return fail(result.error);
    return { ok: true, data: normalizeGeneratedPersona(result.data) };
  } catch (cause) {
    return fail(errorText(cause, "The persona could not be written. Try again."));
  }
}
