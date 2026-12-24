"use client";

// src/features/tools/chatbot/hooks/useChatbot.ts
/**
 * Chat state for the chatbot page: personas, chats, the open chat, and replies. The server
 * saves each turn, so a closed tab keeps the question and any reply that finished.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  deleteChat,
  loadChatbotState,
  loadThreadMessages,
  regenerateReply,
  saveChatbotSettings,
  savePersonaList,
  sendChatMessage,
} from "../actions";
import { MESSAGE_CHARS } from "../lib/request";
import { DEFAULT_CHATBOT_SETTINGS } from "../lib/settings-model";
import { createMessage, threadsForPersona } from "../lib/thread-model";
import type { ActionResult, ChatMessage, ChatbotSettings, ChatbotState, Persona, TurnResult } from "../types";
import { speakText } from "@/features/tools/text-to-speech/lib/browser-speech";

const OFFLINE = "Could not reach the server. Check your connection and try again.";

/** A Server Action that cannot reach the server throws; turn that into the usual error result. */
function safely<T>(action: Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  return action.catch(() => ({ ok: false as const, error: OFFLINE }));
}

export function useChatbot() {
  const [state, setState] = useState<ChatbotState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string | null>(null);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [regenerating, setRegenerating] = useState(false);
  const [opening, setOpening] = useState(false);
  // Bumped whenever the open chat changes, so a slow load cannot overwrite a newer choice.
  const viewRef = useRef(0);

  useEffect(() => {
    let active = true;
    loadChatbotState()
      .then((result) => {
        if (!active) return;
        if (result.ok) setState(result.data);
        else setLoadError(result.error);
      })
      .catch(() => {
        if (active) setLoadError(OFFLINE);
      });
    return () => {
      active = false;
    };
  }, []);

  const personas = useMemo(() => state?.personas ?? [], [state]);
  const settings = state?.settings ?? DEFAULT_CHATBOT_SETTINGS;
  const defaultPersonaId = personas.some((p) => p.id === settings.defaultPersonaId)
    ? settings.defaultPersonaId
    : (personas[0]?.id ?? null);
  const activePersonaId = personas.some((p) => p.id === selectedPersonaId) ? selectedPersonaId : defaultPersonaId;
  const activePersona: Persona | null = personas.find((p) => p.id === activePersonaId) ?? null;
  const personaThreads = useMemo(
    () => (state && activePersona ? threadsForPersona(state.threads, activePersona.id) : []),
    [state, activePersona],
  );

  const applyTurn = useCallback(
    (result: TurnResult) => {
      setThreadId(result.thread.id);
      setMessages(result.messages);
      setState((prev) =>
        prev ? { ...prev, threads: [result.thread, ...prev.threads.filter((t) => t.id !== result.thread.id)] } : prev,
      );
      const last = result.messages[result.messages.length - 1];
      if (last?.role === "assistant" && last.status === "done" && settings.autoSpeak) {
        speakText(last.content, { onError: (message) => toast.error(message) });
      }
    },
    [settings.autoSpeak],
  );

  const resetChat = useCallback(() => {
    viewRef.current += 1;
    setOpening(false);
    setThreadId(null);
    setMessages([]);
    setError(null);
  }, []);

  const selectPersona = useCallback(
    (id: string) => {
      if (sending) return;
      setSelectedPersonaId(id);
      resetChat();
    },
    [sending, resetChat],
  );

  const startNewChat = useCallback(() => {
    if (!sending) resetChat();
  }, [sending, resetChat]);

  const openThread = useCallback(
    async (id: string) => {
      if (sending || id === threadId) return;
      resetChat();
      const view = viewRef.current;
      // Pin the persona, so changing the default cannot detach the open chat from its persona.
      setSelectedPersonaId(activePersonaId);
      setThreadId(id);
      setOpening(true);
      const result = await safely(loadThreadMessages(id));
      if (view !== viewRef.current) return;
      setOpening(false);
      if (!result.ok) {
        setThreadId(null);
        setError(result.error);
        return;
      }
      setMessages(result.data);
    },
    [sending, threadId, activePersonaId, resetChat],
  );

  const removeThread = useCallback(
    async (id: string) => {
      // The caller confirms first (two taps in ChatSidebar), so no second prompt here.
      if (sending) return;
      const result = await safely(deleteChat(id));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setState((prev) => (prev ? { ...prev, threads: prev.threads.filter((t) => t.id !== id) } : prev));
      if (threadId === id) resetChat();
    },
    [sending, threadId, resetChat],
  );

  const send = useCallback(async () => {
    const text = draft.trim();
    if (!text || text.length > MESSAGE_CHARS || sending || opening || !activePersona) return;
    setSelectedPersonaId(activePersona.id);
    setSending(true);
    setError(null);
    setDraft("");
    const optimistic = createMessage("user", text, "done");
    setMessages((prev) => [...prev, optimistic]);
    const result = await safely(sendChatMessage({ threadId, personaId: activePersona.id, text }));
    setSending(false);
    if (!result.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      // Keep anything typed while waiting.
      setDraft((next) => (next.trim() ? `${text}\n\n${next}` : text));
      setError(result.error);
      return;
    }
    applyTurn(result.data);
  }, [draft, sending, opening, activePersona, threadId, applyTurn]);

  const regenerate = useCallback(async () => {
    if (sending || !threadId) return;
    setSending(true);
    setRegenerating(true);
    setError(null);
    const result = await safely(regenerateReply(threadId));
    setSending(false);
    setRegenerating(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    applyTurn(result.data);
  }, [sending, threadId, applyTurn]);

  const savePersonas = useCallback(
    async (next: Persona[]) => {
      const result = await safely(savePersonaList(next));
      if (!result.ok) return result.error;
      const keptIds = new Set(result.data.map((p) => p.id));
      // The server drops a removed persona's chats, so drop them here too.
      setState((prev) =>
        prev ? { ...prev, personas: result.data, threads: prev.threads.filter((t) => keptIds.has(t.personaId)) } : prev,
      );
      if (activePersonaId && !keptIds.has(activePersonaId)) resetChat();
      return null;
    },
    [activePersonaId, resetChat],
  );

  const saveSettings = useCallback(async (next: ChatbotSettings) => {
    const result = await safely(saveChatbotSettings(next));
    if (!result.ok) return result.error;
    setState((prev) => (prev ? { ...prev, settings: result.data } : prev));
    return null;
  }, []);

  return {
    loaded: state !== null || loadError !== null,
    loadFailed: loadError !== null,
    error: error ?? loadError,
    personas,
    settings,
    defaultPersonaId,
    threads: state?.threads ?? [],
    activePersona,
    personaThreads,
    activeThreadId: threadId,
    messages,
    draft,
    setDraft,
    sending,
    regenerating,
    opening,
    selectPersona,
    startNewChat,
    openThread,
    removeThread,
    send,
    regenerate,
    savePersonas,
    saveSettings,
  };
}

export type ChatbotController = ReturnType<typeof useChatbot>;
