"use client";
// src/features/learning/next-topic-suggestor/hooks/useLocalDraft.ts
/** Browser-only UI draft (localStorage) for the form and its last result. `normalize` checks stored JSON before use. */
import { useEffect, useState } from "react";

export function useLocalDraft<T>(key: string, defaults: T, normalize: (raw: unknown) => T) {
  const [value, setValue] = useState<T>(defaults);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let raw: unknown = null;
    try {
      const stored = window.localStorage.getItem(key);
      raw = stored ? JSON.parse(stored) : null;
    } catch {
      raw = null;
    }
    // Hydration pattern: reading a client store into state after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValue(normalize(raw));
    setReady(true);
  }, [key, normalize]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage is full or disabled: the draft is simply not kept.
    }
  }, [ready, key, value]);

  return [value, setValue] as const;
}
