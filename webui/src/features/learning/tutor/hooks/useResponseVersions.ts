// src/features/learning/tutor/hooks/useResponseVersions.ts
/**
 * Versioned response history for the Adaptive Tutor, stored in browser
 * localStorage (never the server). Each generation appends a version and jumps
 * to it; the user can browse older versions or reset the whole history.
 */
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSessionScope } from "@/features/sessions/components/tool-sessions";
import { markUnderstood } from "../lib/understood";
import {
  TutorResponseListSchema,
  type TutorResponse,
} from "../types";

interface UseResponseVersionsOptions {
  /** Versioned localStorage key, e.g. "learning.tutor.responses.v1". */
  storageKey: string;
}

export function useResponseVersions({ storageKey: baseKey }: UseResponseVersionsOptions) {
  // Inside a ToolSessions scope this is the active server session.
  const { storage } = useSessionScope();
  const storageKey = baseKey;
  const [versions, setVersions] = useState<TutorResponse[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [hydrated, setHydrated] = useState(false);
  // The JSON the store already holds. Writing it again on mount would only bump the stored
  // timestamp, which makes ToolSessions re-read and remount the page.
  const storedJson = useRef<string | null>(null);

  // Restore the version list after mount (client-only, no SSR mismatch).
  useEffect(() => {
    try {
      const raw = storage.getItem(storageKey);
      storedJson.current = raw ?? JSON.stringify([]);
      if (raw) {
        const parsed = TutorResponseListSchema.safeParse(JSON.parse(raw));
        if (parsed.success && parsed.data.length > 0) {
          // Hydration pattern: reading a client store into state after mount.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setVersions(parsed.data);
          setActiveIndex(parsed.data.length - 1);
          storedJson.current = JSON.stringify(parsed.data);
        }
      }
    } catch (error) {
      console.error(`[useResponseVersions] Failed to restore "${storageKey}":`, error);
    } finally {
      setHydrated(true);
    }
  }, [storageKey, storage]);

  // Persist on every change once hydrated, but only when the list really changed.
  useEffect(() => {
    if (!hydrated) return;
    const json = JSON.stringify(versions);
    if (json === storedJson.current) return;
    try {
      storage.setItem(storageKey, json);
      storedJson.current = json;
    } catch (error) {
      console.error(`[useResponseVersions] Failed to persist "${storageKey}":`, error);
    }
  }, [storageKey, storage, versions, hydrated]);

  const push = useCallback((response: TutorResponse) => {
    setVersions((current) => {
      const next = [...current, response];
      setActiveIndex(next.length - 1);
      return next;
    });
  }, []);

  const goTo = useCallback(
    (index: number) => {
      if (versions.length === 0) return;
      setActiveIndex(Math.min(Math.max(index, 0), versions.length - 1));
    },
    [versions.length]
  );

  /** Removes one version. The active index moves to the nearest remaining version. */
  const removeAt = useCallback(
    (index: number) => {
      if (index < 0 || index >= versions.length) return;
      const next = versions.filter((_, i) => i !== index);
      setVersions(next);
      setActiveIndex((current) => {
        if (next.length === 0) return -1;
        if (index < current) return current - 1;
        if (index === current) return Math.min(index, next.length - 1);
        return current;
      });
    },
    [versions]
  );

  /** Marks one version as understood. Only the saved list changes; nothing is sent. */
  const markAt = useCallback((index: number, at: string) => {
    setVersions((current) => markUnderstood(current, index, at));
  }, []);

  const reset = useCallback(() => {
    setVersions([]);
    setActiveIndex(-1);
    try {
      storage.removeItem(storageKey);
    } catch {
      // ignore storage errors
    }
  }, [storageKey, storage]);

  const active = activeIndex >= 0 ? (versions[activeIndex] ?? null) : null;

  return {
    versions,
    activeIndex,
    active,
    hydrated,
    push,
    goTo,
    removeAt,
    markAt,
    reset,
  };
}
