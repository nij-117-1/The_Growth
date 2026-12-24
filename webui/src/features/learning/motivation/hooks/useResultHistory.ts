// src/features/learning/motivation/hooks/useResultHistory.ts
/**
 * Device-local history of generated results (last 20 unstarred, favourites kept),
 * persisted through the same hook the tool drafts use.
 */
"use client";

import { useCallback, useMemo } from "react";
import type { ZodType } from "zod";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import {
  addToHistory,
  clearHistory,
  newHistoryId,
  parseHistory,
  toggleStar,
  type ClearMode,
  type HistoryEntry,
} from "../lib/history";

export function useResultHistory<T>(storageKey: string, resultSchema: ZodType<T>) {
  const { value, setValue } = usePersistedState<unknown>({ key: storageKey, initialValue: [] });

  const entries = useMemo(() => parseHistory(value, resultSchema), [value, resultSchema]);

  const record = useCallback(
    (result: T) => {
      setValue((previous: unknown) => {
        const entry: HistoryEntry<T> = {
          id: newHistoryId(),
          savedAt: new Date().toISOString(),
          starred: false,
          result,
        };
        return addToHistory(parseHistory(previous, resultSchema), entry);
      });
    },
    [setValue, resultSchema]
  );

  /** Rewrites saved results that `matches` accepts, for example after the learner writes on one. */
  const update = useCallback(
    (matches: (result: T) => boolean, next: T) => {
      setValue((previous: unknown) =>
        parseHistory(previous, resultSchema).map((entry) =>
          matches(entry.result) ? { ...entry, result: next } : entry
        )
      );
    },
    [setValue, resultSchema]
  );

  const toggleFavourite = useCallback(
    (id: string) => {
      setValue((previous: unknown) => toggleStar(parseHistory(previous, resultSchema), id));
    },
    [setValue, resultSchema]
  );

  const clear = useCallback(
    (mode: ClearMode) => {
      setValue((previous: unknown) => clearHistory(parseHistory(previous, resultSchema), mode));
    },
    [setValue, resultSchema]
  );

  return { entries, record, update, toggleFavourite, clear };
}
