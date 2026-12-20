// src/features/learning/tutor-chat/hooks/useTutorChat.ts
/**
 * Orchestrates a single active tutor chat session: loads the persisted session
 * from the server, sends turns (appending user + assistant messages), debounce-
 * autosaves the editable master topic / context, and tracks which assistant
 * reply's educational breakdown the right-hand panel should show.
 *
 * Every server write goes through one runner. Before it runs, any unsaved topic
 * or context edit is saved, so a turn never uses a stale topic.
 */
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  clearSessionAction,
  editLastQuestionAction,
  getSessionAction,
  regenerateLastReplyAction,
  renameSessionAction,
  sendTurnAction,
  updateSessionSettingsAction,
} from "../actions/sessions";
import type { TutorChatSession } from "../types";

export interface TutorSettings {
  master_topic: string;
  additional_context: string;
}

export type SettingsStatus = "idle" | "saving" | "saved" | "error";

const SETTINGS_DEBOUNCE_MS = 600;

interface RunOptions {
  /** Shown as the question while the tutor replies. */
  pendingText?: string | null;
  onSuccess?: () => void;
  onError?: () => void;
}

export function useTutorChat(sessionId: string) {
  const [session, setSession] = useState<TutorChatSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [turnError, setTurnError] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  // The question being answered, shown in the transcript while the tutor replies.
  const [pendingUserInput, setPendingUserInput] = useState<string | null>(null);
  // True while the composer holds the last question, to be re-sent in place.
  const [editingLast, setEditingLast] = useState(false);
  const [breakdownIndex, setBreakdownIndex] = useState(0);
  const [settings, setSettings] = useState<TutorSettings | null>(null);
  const [settingsStatus, setSettingsStatus] = useState<SettingsStatus>("idle");
  const [isPending, startTransition] = useTransition();

  const savedSettingsRef = useRef<string>("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const found = await getSessionAction(sessionId);
      if (!found) {
        setSession(null);
        setLoadError("Session not found or you no longer have access.");
        return;
      }
      setSession(found);
      const nextSettings: TutorSettings = {
        master_topic: found.master_topic,
        additional_context: found.additional_context,
      };
      savedSettingsRef.current = JSON.stringify(nextSettings);
      setSettings(nextSettings);
      setBreakdownIndex(Math.max(found.breakdowns.length - 1, 0));
    } catch (error) {
      setSession(null);
      setLoadError(error instanceof Error ? error.message : "Failed to load session.");
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    // Mount-time load; the loading flag is the intended first paint feedback.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const updateSettings = useCallback((patch: Partial<TutorSettings>) => {
    setSettings((current) => (current ? { ...current, ...patch } : current));
  }, []);

  /**
   * Saves the topic and context if they differ from the last saved values.
   * Throws when the save fails, so a turn does not run on unsaved settings.
   */
  const persistSettings = useCallback(async (): Promise<void> => {
    if (!session || !settings) return;
    const serialized = JSON.stringify(settings);
    if (serialized === savedSettingsRef.current) return;
    savedSettingsRef.current = serialized;
    setSettingsStatus("saving");
    setSettingsError(null);
    try {
      const updated = await updateSessionSettingsAction(session.id, settings);
      setSession(updated);
      setSettingsStatus("saved");
    } catch (error) {
      savedSettingsRef.current = "";
      setSettingsStatus("error");
      const message = error instanceof Error ? error.message : "Failed to save settings.";
      setSettingsError(message);
      throw error;
    }
  }, [session, settings]);

  useEffect(() => {
    if (!session || !settings) return;
    if (JSON.stringify(settings) === savedSettingsRef.current) return;
    const timer = setTimeout(() => {
      startTransition(async () => {
        // The error is already shown in settingsError; nothing more to do here.
        await persistSettings().catch(() => undefined);
      });
    }, SETTINGS_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [settings, session, persistSettings]);

  /**
   * Applies the session the server returns after a write. That session is the
   * stored state at write time, so it includes writes from other tabs. Topic and
   * context follow the server, unless the user has typed edits not yet saved.
   */
  const applyServerSession = useCallback((updated: TutorChatSession) => {
    setSession(updated);
    setBreakdownIndex(Math.max(updated.breakdowns.length - 1, 0));
    const previouslySaved = savedSettingsRef.current;
    const serverSettings: TutorSettings = {
      master_topic: updated.master_topic,
      additional_context: updated.additional_context,
    };
    const serialized = JSON.stringify(serverSettings);
    if (serialized === previouslySaved) return;
    savedSettingsRef.current = serialized;
    setSettings((current) =>
      current && JSON.stringify(current) === previouslySaved ? serverSettings : current
    );
  }, []);

  /**
   * Runs one server write. Saves any unsaved settings first, then applies the
   * returned session. Only one write runs at a time (isPending guards it).
   */
  const runServerTask = useCallback(
    (task: () => Promise<TutorChatSession>, options: RunOptions = {}) => {
      if (!session || isPending) return;
      setTurnError(null);
      setPendingUserInput(options.pendingText ?? null);
      startTransition(async () => {
        try {
          await persistSettings();
          const updated = await task();
          applyServerSession(updated);
          options.onSuccess?.();
        } catch (error) {
          setTurnError(
            error instanceof Error ? error.message : "Something went wrong. Please try again."
          );
          options.onError?.();
        } finally {
          setPendingUserInput(null);
        }
      });
    },
    [session, isPending, persistSettings, applyServerSession]
  );

  const sendTurn = useCallback(() => {
    const userInput = draft.trim();
    if (!userInput || isPending || !session || !settings) return;
    if (!settings.master_topic.trim()) {
      setTurnError("Set a master topic before asking a question.");
      return;
    }

    const editing = editingLast;
    setDraft("");
    if (editing) setEditingLast(false);

    runServerTask(
      () =>
        editing
          ? editLastQuestionAction(session.id, { user_input: userInput })
          : sendTurnAction(session.id, { user_input: userInput }),
      {
        pendingText: editing ? null : userInput,
        onError: () => {
          setDraft(userInput);
          if (editing) setEditingLast(true);
        },
      }
    );
  }, [draft, isPending, session, settings, editingLast, runServerTask]);

  /** Loads the last question into the composer so it can be re-sent. */
  const beginEditLast = useCallback(() => {
    if (!session || isPending) return;
    const lastQuestion = [...session.chat_history].reverse().find((m) => m.role === "user");
    if (!lastQuestion) {
      setTurnError("There is no question to edit yet.");
      return;
    }
    setTurnError(null);
    setDraft(lastQuestion.content);
    setEditingLast(true);
  }, [session, isPending]);

  const cancelEdit = useCallback(() => {
    setEditingLast(false);
    setDraft("");
  }, []);

  const regenerateLastReply = useCallback(() => {
    if (!session) return;
    runServerTask(() => regenerateLastReplyAction(session.id));
  }, [session, runServerTask]);

  const renameSession = useCallback(
    (title: string, onDone?: () => void) => {
      if (!session) return;
      runServerTask(() => renameSessionAction(session.id, { title }), { onSuccess: onDone });
    },
    [session, runServerTask]
  );

  /** Empties the messages. The caller must confirm first. */
  const clearChat = useCallback(() => {
    if (!session) return;
    runServerTask(() => clearSessionAction(session.id), {
      onSuccess: () => {
        setEditingLast(false);
        setDraft("");
      },
    });
  }, [session, runServerTask]);

  const breakdown = session ? (session.breakdowns[breakdownIndex] ?? []) : [];

  const goToBreakdown = useCallback(
    (index: number) => {
      if (!session || session.breakdowns.length === 0) return;
      setBreakdownIndex(Math.min(Math.max(index, 0), session.breakdowns.length - 1));
    },
    [session]
  );

  return {
    session,
    isLoading,
    loadError,
    turnError,
    settingsError,
    draft,
    setDraft,
    sendTurn,
    isPending,
    pendingUserInput,
    editingLast,
    beginEditLast,
    cancelEdit,
    regenerateLastReply,
    renameSession,
    clearChat,
    settings,
    updateSettings,
    settingsStatus,
    breakdown,
    breakdownIndex,
    breakdownCount: session?.breakdowns.length ?? 0,
    goToBreakdown,
  };
}
