"use client";

// src/features/tools/chatbot/hooks/useChatbot.ts
/**
 * Chat state for the chatbot page: personas, chats, the open chat, and replies. The server
 * saves each turn, so a closed tab keeps the question and any reply that finished.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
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
import { DEFAULT_CHATBOT_SETTINGS } from "../lib/settings-model";
import { createMessage, threadsForPersona } from "../lib/thread-model";
import type { ChatMessage, ChatbotSettings, ChatbotState, ChatThread, Persona, TurnResult } from "../types";
import { speakText } from "@/features/tools/text-to-speech/lib/browser-speech";

export function useChatbot() {
  const [state, setState] = useState<ChatbotState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string | null>(null);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadChatbotState().then((result) => {
      if (!active) return;
      if (result.ok) setState(result.data);
      else setLoadError(result.error);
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

  const selectPersona = useCallback(
    (id: string) => {
      if (sending) return;
      setSelectedPersonaId(id);
      setThreadId(null);
      setMessages([]);
      setError(null);
    },
    [sending],
  );

  const startNewChat = useCallback(() => {
    if (sending) return;
    setThreadId(null);
    setMessages([]);
    setError(null);
  }, [sending]);

  const openThread = useCallback(
    async (id: string) => {
      if (sending) return;
      setError(null);
      const result = await loadThreadMessages(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setThreadId(id);
      setMessages(result.data);
    },
    [sending],
  );

  const removeThread = useCallback(
    async (id: string) => {
      // The caller confirms first (two taps in ChatView), so no second prompt here.
      if (sending) return;
      const result = await deleteChat(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setState((prev) => (prev ? { ...prev, threads: prev.threads.filter((t) => t.id !== id) } : prev));
      if (threadId === id) {
        setThreadId(null);
        setMessages([]);
      }
    },
    [sending, threadId],
  );

  const send = useCallback(async () => {
    const text = draft.trim();
    if (!text || sending || !activePersona) return;
    setSending(true);
    setError(null);
    setDraft("");
    const optimistic = createMessage("user", text, "done");
    setMessages((prev) => [...prev, optimistic]);
    const result = await sendChatMessage({ threadId, personaId: activePersona.id, text });
    setSending(false);
    if (!result.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setDraft(text);
      setError(result.error);
      return;
    }
    applyTurn(result.data);
  }, [draft, sending, activePersona, threadId, applyTurn]);

  const regenerate = useCallback(async () => {
    if (sending || !threadId) return;
    setSending(true);
    setError(null);
    const result = await regenerateReply(threadId);
    setSending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    applyTurn(result.data);
  }, [sending, threadId, applyTurn]);

  const savePersonas = useCallback(async (next: Persona[]) => {
    const result = await savePersonaList(next);
    if (!result.ok) return result.error;
    setState((prev) => (prev ? { ...prev, personas: result.data } : prev));
    return null;
  }, []);

  const saveSettings = useCallback(async (next: ChatbotSettings) => {
    const result = await saveChatbotSettings(next);
    if (!result.ok) return result.error;
    setState((prev) => (prev ? { ...prev, settings: result.data } : prev));
    return null;
  }, []);

  const threadTitle = (thread: ChatThread | undefined) => thread?.title ?? "New chat";

  return {
    loaded: state !== null || loadError !== null,
    loadFailed: loadError !== null,
    error: error ?? loadError,
    personas,
    settings,
    activePersona,
    personaThreads,
    activeThreadId: threadId,
    activeTitle: threadTitle(state?.threads.find((t) => t.id === threadId)),
    messages,
    draft,
    setDraft,
    sending,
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
