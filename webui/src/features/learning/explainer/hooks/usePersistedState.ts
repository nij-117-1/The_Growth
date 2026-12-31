// src/features/learning/explainer/hooks/usePersistedState.ts
/**
 * Generic, hydration-safe localStorage-backed state.
 * Reads once after mount (avoids SSR mismatch), persists on change with a
 * debounce, and exposes a clear() helper. Storage errors degrade gracefully.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSessionScope } from "@/features/sessions/components/tool-sessions";

export type PersistStatus = "idle" | "saving" | "saved";

interface UsePersistedStateOptions<T> {
  /** Unique localStorage key (prefix with feature + version). */
  key: string;
  /** Fallback value when nothing is stored. */
  initialValue: T;
  /** Debounce delay in ms before writing to localStorage. */
  debounceMs?: number;
}

export function usePersistedState<T>({
  key: baseKey,
  initialValue,
  debounceMs = 300,
}: UsePersistedStateOptions<T>) {
  // Inside a ToolSessions scope this is the active server session; elsewhere localStorage.
  const { storage } = useSessionScope();
  const key = baseKey;
  const [value, setValue] = useState<T>(initialValue);
  const [status, setStatus] = useState<PersistStatus>("idle");
  const [hydrated, setHydrated] = useState(false);
  // The debounced write still waiting to run, so leaving the page can run it instead of losing it.
  const pendingWrite = useRef<(() => void) | null>(null);
  // The JSON the store already holds (what was read, or last written). Writing it again would
  // only bump the stored timestamp, which makes ToolSessions re-read and remount the page.
  const storedJson = useRef<string | null>(null);

  // Restore from localStorage after mount (client-only, no SSR mismatch).
  useEffect(() => {
    try {
      const raw = storage.getItem(key);
      // Hydration pattern: reading a client store into state after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) {
        const parsed = JSON.parse(raw) as T;
        storedJson.current = JSON.stringify(parsed);
        setValue(parsed);
      } else {
        storedJson.current = JSON.stringify(initialValue);
      }
    } catch (error) {
      console.error(`[usePersistedState] Failed to restore "${key}":`, error);
    } finally {
      setHydrated(true);
    }
    // initialValue is read once, at hydration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, storage]);

  // Debounced write on every change.
  useEffect(() => {
    if (!hydrated) return;
    const json = JSON.stringify(value);
    if (json === storedJson.current) {
      // Nothing changed since the store was read or last written, so nothing is waiting to be
      // written either (a change that was undone before the debounce ran is dropped).
      pendingWrite.current = null;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus("saved");
      return;
    }
    // "saving" is intentional synchronous feedback while the debounce runs.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus("saving");
    const write = () => {
      pendingWrite.current = null;
      try {
        storage.setItem(key, json);
        storedJson.current = json;
        setStatus("saved");
      } catch (error) {
        console.error(`[usePersistedState] Failed to persist "${key}":`, error);
        setStatus("saved");
      }
    };
    pendingWrite.current = write;
    const timer = setTimeout(write, debounceMs);
    return () => clearTimeout(timer);
  }, [key, value, debounceMs, hydrated, storage]);

  // Unmount, or a new key or store: run the waiting write against the old one.
  useEffect(() => () => pendingWrite.current?.(), [key, storage]);

  const clear = useCallback(() => {
    pendingWrite.current = null;
    try {
      storage.removeItem(key);
    } catch {
      // ignore storage errors
    }
    setValue(initialValue);
    setStatus("saved");
  }, [key, initialValue, storage]);

  return { value, setValue, status, clear, hydrated };
}
