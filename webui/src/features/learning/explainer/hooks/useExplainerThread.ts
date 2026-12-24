// src/features/learning/explainer/hooks/useExplainerThread.ts
/**
 * Runs one Explainer tool as a conversation. Each successful run becomes one exchange in the
 * thread: the learner's question, then the tool's answer. The thread is the tool's result history
 * (oldest first), so the saved data format does not change.
 *
 * Inside a ToolSessions scope, the form draft and the thread are stored with the active session,
 * so each saved session has its own conversation.
 */
"use client";

import { useCallback, useRef, useState, type BaseSyntheticEvent, type ReactNode } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import type { z } from "zod";
import { usePersistedForm } from "./usePersistedForm";
import { useResultHistory } from "./useResultHistory";
import { useToolRequest } from "./useToolRequest";
import type { PersistStatus } from "./usePersistedState";
import { trackSessionWork, useSessions } from "@/features/sessions/components/tool-sessions";

export interface ExplainerTurn {
  id: string;
  /** The learner's question, shown as their message. */
  prompt: string;
  /** One short line under the question, e.g. "beginner · Use a metaphor". */
  details: string;
  /** The tool's answer, shown as the reply. */
  answer: ReactNode;
}

export interface ExplainerPending {
  prompt: string;
  details: string;
}

interface UseExplainerThreadOptions<TForm extends FieldValues, TResponse> {
  schema: z.ZodType<TForm>;
  /** Versioned key for the form draft (used outside a session as a fallback). */
  storageKey: string;
  /** Versioned key for the thread. */
  historyKey: string;
  defaults: TForm;
  run: (input: TForm) => Promise<TResponse>;
  /** The learner's question, taken from the submitted form. */
  labelOf: (form: TForm) => string;
  /** The short detail line, taken from the submitted form. */
  detailsOf: (form: TForm) => string;
  /** What is kept of the submitted values. Use it to drop large, model-only fields. */
  toStored?: (form: TForm) => TForm;
  /** Renders one answer. The entry id lets an answer save an edit back to its own exchange. */
  renderAnswer: (result: TResponse, entryId: string, form: TForm, busy: boolean) => ReactNode;
}

export interface UseExplainerThreadResult<TForm extends FieldValues, TResponse> {
  form: UseFormReturn<TForm>;
  status: PersistStatus;
  /** Submit handler for the composer form. */
  send: (event?: BaseSyntheticEvent) => Promise<void>;
  turns: ExplainerTurn[];
  /** The question being answered right now, or null. */
  pending: ExplainerPending | null;
  isPending: boolean;
  /** Error of a run sent from the composer form. */
  error: string | null;
  /** Error of a run started with `ask` (a follow-up), shown in the thread. */
  askError: string | null;
  /** Runs a follow-up built in code, without touching the composer's draft. */
  ask: (values: TForm) => void;
  /** Repeats a failed `ask`. */
  retry: () => void;
  /** True after "Stop waiting" on the latest run, until the next one starts. */
  stopped: boolean;
  stop: () => void;
  /** Saves a changed result back to its exchange in the thread. */
  updateExchange: (id: string, result: TResponse | ((previous: TResponse) => TResponse)) => void;
  clear: () => void;
  resetDraft: () => void;
  clearDraft: () => void;
}

export function useExplainerThread<TForm extends FieldValues, TResponse>({
  schema,
  storageKey,
  historyKey,
  defaults,
  run,
  labelOf,
  detailsOf,
  toStored,
  renderAnswer,
}: UseExplainerThreadOptions<TForm, TResponse>): UseExplainerThreadResult<TForm, TResponse> {
  const persisted = usePersistedForm<TForm, TResponse>({ schema, storageKey, defaults });
  const history = useResultHistory<TForm, TResponse>({ storageKey: historyKey, formSchema: schema });
  const [pendingForm, setPendingForm] = useState<TForm | null>(null);
  const [fromAsk, setFromAsk] = useState(false);
  const [stopped, setStopped] = useState(false);
  const toolId = useSessions()?.toolId;
  const releaseRef = useRef<(() => void) | null>(null);

  // A running answer belongs to this session: block session switches until it ends.
  const trackedRun = async (input: TForm) => {
    const release = toolId ? trackSessionWork(toolId) : null;
    releaseRef.current = release;
    try {
      return await run(input);
    } finally {
      release?.();
    }
  };

  const tool = useToolRequest<TForm, TResponse>({
    run: trackedRun,
    onSuccess: (response, input) => {
      const stored = toStored ? toStored(input) : input;
      // The draft keeps the composer's own values; a follow-up must not overwrite it.
      if (!fromAsk) persisted.setResult(response);
      history.add(labelOf(stored), stored, response);
    },
  });

  function start(values: TForm, viaAsk: boolean) {
    setPendingForm(values);
    setFromAsk(viaAsk);
    setStopped(false);
    tool.execute(values);
  }

  const send = persisted.form.handleSubmit((values) => start(values, false));

  const stop = useCallback(() => {
    setStopped(true);
    releaseRef.current?.();
    tool.cancel();
  }, [tool]);

  // Oldest first, so the newest exchange sits at the bottom of the conversation.
  const turns: ExplainerTurn[] = [...history.entries].reverse().map((entry) => ({
    id: entry.id,
    prompt: entry.label,
    details: detailsOf(entry.form),
    answer: renderAnswer(entry.result, entry.id, entry.form, tool.isPending),
  }));

  const pending: ExplainerPending | null =
    tool.isPending && pendingForm ? { prompt: labelOf(pendingForm), details: detailsOf(pendingForm) } : null;

  return {
    form: persisted.form,
    status: persisted.status,
    send,
    turns,
    pending,
    isPending: tool.isPending,
    error: fromAsk ? null : tool.error,
    askError: fromAsk ? tool.error : null,
    ask: (values) => {
      if (!tool.isPending) start(values, true);
    },
    retry: () => {
      if (pendingForm && !tool.isPending) start(pendingForm, true);
    },
    stopped,
    stop,
    updateExchange: history.replaceResult,
    clear: history.clear,
    resetDraft: persisted.resetDraft,
    clearDraft: persisted.clearDraft,
  };
}
