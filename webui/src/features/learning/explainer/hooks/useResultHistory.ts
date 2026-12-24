// src/features/learning/explainer/hooks/useResultHistory.ts
/**
 * The last RESULT_HISTORY_LIMIT successful results of one tool, newest first.
 *
 * Stored with usePersistedState under its own versioned key, next to the draft key, so the draft
 * (form + latest result) stays as it was. Each entry keeps the form values it was generated from,
 * so it can be reopened exactly. Loading validates every entry and drops any that do not match, so
 * old or damaged data never breaks the page. Adding is additive: no existing data is migrated.
 */
"use client";

import { useCallback, useMemo } from "react";
import type { FieldValues } from "react-hook-form";
import { z } from "zod";
import { usePersistedState } from "./usePersistedState";

export const RESULT_HISTORY_LIMIT = 20;

export interface ResultHistoryEntry<TForm, TResult> {
  id: string;
  /** Short name shown in the list, usually the topic the learner typed. */
  label: string;
  /** ISO time of the run. */
  savedAt: string;
  /** Form values the result was generated from. */
  form: TForm;
  result: TResult;
}

const storedEntrySchema = z.object({
  id: z.string(),
  label: z.string(),
  savedAt: z.string(),
  form: z.unknown(),
  result: z.unknown(),
});

const EMPTY: never[] = [];

/** Keeps only entries that still match the form schema and have a result. */
function parseEntries<TForm, TResult>(
  raw: unknown,
  formSchema: z.ZodType<TForm>
): ResultHistoryEntry<TForm, TResult>[] {
  if (!Array.isArray(raw)) return [];
  const entries: ResultHistoryEntry<TForm, TResult>[] = [];
  for (const item of raw) {
    const stored = storedEntrySchema.safeParse(item);
    if (!stored.success || stored.data.result == null) continue;
    const form = formSchema.safeParse(stored.data.form);
    if (!form.success) continue;
    entries.push({
      id: stored.data.id,
      label: stored.data.label,
      savedAt: stored.data.savedAt,
      form: form.data,
      result: stored.data.result as TResult,
    });
    if (entries.length === RESULT_HISTORY_LIMIT) break;
  }
  return entries;
}

function newEntryId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

interface UseResultHistoryOptions<TForm extends FieldValues> {
  /** Versioned localStorage key, e.g. "learning.explainer.explain.history.v1". */
  storageKey: string;
  /** Validates each stored form when loading. Same schema as the tool's request. */
  formSchema: z.ZodType<TForm>;
}

export interface UseResultHistoryResult<TForm, TResult> {
  /** Newest first, at most RESULT_HISTORY_LIMIT. */
  entries: ResultHistoryEntry<TForm, TResult>[];
  /** Records a successful run. The oldest entry drops off past the limit. */
  add: (label: string, form: TForm, result: TResult) => void;
  /** Replaces the stored result of one entry (for example after the learner edits a note on it). */
  replaceResult: (id: string, result: TResult | ((previous: TResult) => TResult)) => void;
  /** Deletes the whole history for this tool. */
  clear: () => void;
}

export function useResultHistory<TForm extends FieldValues, TResult>({
  storageKey,
  formSchema,
}: UseResultHistoryOptions<TForm>): UseResultHistoryResult<TForm, TResult> {
  const { value: stored, setValue, clear: clearStored } = usePersistedState<
    ResultHistoryEntry<TForm, TResult>[]
  >({
    key: storageKey,
    initialValue: EMPTY,
  });

  const entries = useMemo(() => parseEntries<TForm, TResult>(stored, formSchema), [stored, formSchema]);

  const add = useCallback(
    (label: string, form: TForm, result: TResult) => {
      const entry: ResultHistoryEntry<TForm, TResult> = {
        id: newEntryId(),
        label: label.trim().slice(0, 120) || "Untitled",
        savedAt: new Date().toISOString(),
        form,
        result,
      };
      setValue((previous) =>
        [entry, ...parseEntries<TForm, TResult>(previous, formSchema)].slice(0, RESULT_HISTORY_LIMIT)
      );
    },
    [setValue, formSchema]
  );

  const replaceResult = useCallback(
    (id: string, result: TResult | ((previous: TResult) => TResult)) => {
      setValue((previous) =>
        parseEntries<TForm, TResult>(previous, formSchema).map((entry) => {
          if (entry.id !== id) return entry;
          const next =
            typeof result === "function" ? (result as (previous: TResult) => TResult)(entry.result) : result;
          return { ...entry, result: next };
        })
      );
    },
    [setValue, formSchema]
  );

  return { entries, add, replaceResult, clear: clearStored };
}
