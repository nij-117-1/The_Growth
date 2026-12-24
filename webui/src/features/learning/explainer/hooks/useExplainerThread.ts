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

import { useCallback, useState, type BaseSyntheticEvent, type ReactNode } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import type { z } from "zod";
import { usePersistedForm } from "./usePersistedForm";
import { useResultHistory } from "./useResultHistory";
import { useToolRequest } from "./useToolRequest";
import type { PersistStatus } from "./usePersistedState";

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
  /** Renders one answer. The entry id lets an answer save an edit back to its own exchange. */
  renderAnswer: (result: TResponse, entryId: string) => ReactNode;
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
  error: string | null;
  /** True after "Stop waiting" on the latest run, until the next one starts. */
  stopped: boolean;
  stop: () => void;
  /** Saves a changed result back to its exchange in the thread. */
  updateExchange: (id: string, result: TResponse) => void;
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
  renderAnswer,
}: UseExplainerThreadOptions<TForm, TResponse>): UseExplainerThreadResult<TForm, TResponse> {
  const persisted = usePersistedForm<TForm, TResponse>({ schema, storageKey, defaults });
  const history = useResultHistory<TForm, TResponse>({ storageKey: historyKey, formSchema: schema });
  const [pendingForm, setPendingForm] = useState<TForm | null>(null);
  const [stopped, setStopped] = useState(false);

  const tool = useToolRequest<TForm, TResponse>({
    run,
    onSuccess: (response, input) => {
      persisted.setResult(response);
      history.add(labelOf(input), input, response);
    },
  });

  const send = persisted.form.handleSubmit((values) => {
    setPendingForm(values);
    setStopped(false);
    tool.execute(values);
  });

  const stop = useCallback(() => {
    setStopped(true);
    tool.cancel();
  }, [tool]);

  // Oldest first, so the newest exchange sits at the bottom of the conversation.
  const turns: ExplainerTurn[] = [...history.entries].reverse().map((entry) => ({
    id: entry.id,
    prompt: entry.label,
    details: detailsOf(entry.form),
    answer: renderAnswer(entry.result, entry.id),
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
    error: tool.error,
    stopped,
    stop,
    updateExchange: history.replaceResult,
    clear: history.clear,
    resetDraft: persisted.resetDraft,
    clearDraft: persisted.clearDraft,
  };
}
