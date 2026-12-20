// src/features/practice/testing-portal/hooks/usePersistedRecord.ts
/**
 * Keeps small per-item state (a selected option, a typed answer, a grade) in
 * the same storage as the rest of the tool. Inside a ToolSessions scope that is
 * the active server session; elsewhere it is this device. Items are keyed by a
 * stable string, such as the question text, so they survive when new questions
 * are appended to the list.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSessionScope } from "@/features/sessions/components/tool-sessions";

export interface PersistedRecord<T> {
  /** Stored items by key. Empty until the stored data has been read. */
  values: Record<string, Partial<T>>;
  /** True once the stored data has been read. Do not write before this. */
  ready: boolean;
  /** Merge a patch into one item. Pass `undefined` for a field to clear it. */
  update: (key: string, patch: Partial<T>) => void;
  /** Merge patches into several items in one write. */
  updateMany: (entries: [string, Partial<T>][]) => void;
  /** Drop every item whose key is not in `keys`. */
  retain: (keys: string[]) => void;
}

export function usePersistedRecord<T extends object>(storageKey: string): PersistedRecord<T> {
  const { storage } = useSessionScope();
  const [values, setValues] = useState<Record<string, Partial<T>>>({});
  const [ready, setReady] = useState(false);
  const valuesRef = useRef<Record<string, Partial<T>>>({});

  // Read after mount so server and client render the same first frame.
  useEffect(() => {
    let parsed: Record<string, Partial<T>> = {};
    try {
      const raw = storage.getItem(storageKey);
      const value: unknown = raw ? JSON.parse(raw) : null;
      if (value && typeof value === "object" && !Array.isArray(value)) {
        parsed = value as Record<string, Partial<T>>;
      }
    } catch {
      parsed = {};
    }
    valuesRef.current = parsed;
    // Hydrating from storage once after mount is the intended use of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValues(parsed);
    setReady(true);
  }, [storage, storageKey]);

  const write = useCallback(
    (next: Record<string, Partial<T>>) => {
      valuesRef.current = next;
      setValues(next);
      try {
        storage.setItem(storageKey, JSON.stringify(next));
      } catch (error) {
        console.error(`[usePersistedRecord] Failed to persist "${storageKey}":`, error);
      }
    },
    [storage, storageKey]
  );

  const updateMany = useCallback(
    (entries: [string, Partial<T>][]) => {
      const next = { ...valuesRef.current };
      for (const [key, patch] of entries) {
        next[key] = { ...next[key], ...patch };
      }
      write(next);
    },
    [write]
  );

  const update = useCallback((key: string, patch: Partial<T>) => updateMany([[key, patch]]), [updateMany]);

  const retain = useCallback(
    (keys: string[]) => {
      const keep = new Set(keys);
      const current = valuesRef.current;
      const next = Object.fromEntries(Object.entries(current).filter(([key]) => keep.has(key)));
      if (Object.keys(next).length !== Object.keys(current).length) write(next);
    },
    [write]
  );

  return { values, ready, update, updateMany, retain };
}
