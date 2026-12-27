// src/features/utilities/diagram/lib/history.ts
/**
 * Version history for the Diagram Generator.
 * Every generated diagram is pushed to a localStorage list (capped), so users
 * can revisit and restore earlier versions into the "Existing Code" field.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import type { KeyValueStorage } from "@/features/sessions/lib/session-storage";
import { useSessionScope } from "@/features/sessions/components/tool-sessions";

export interface DiagramVersion {
  code: string;
  format: string;
  savedAt: string;
  /** The instruction that made it. Missing on versions saved before it was added. */
  label?: string;
}

const HISTORY_KEY = "tools.diagram.history.v1";
const MAX_VERSIONS = 20;

function readHistory(storage: KeyValueStorage, key: string): DiagramVersion[] {
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is DiagramVersion =>
          !!entry &&
          typeof entry === "object" &&
          typeof (entry as DiagramVersion).code === "string" &&
          typeof (entry as DiagramVersion).format === "string" &&
          typeof (entry as DiagramVersion).savedAt === "string"
      )
      .slice(-MAX_VERSIONS);
  } catch (error) {
    console.error("[useDiagramHistory] Failed to read history:", error);
    return [];
  }
}

function writeHistory(storage: KeyValueStorage, key: string, versions: DiagramVersion[]) {
  try {
    storage.setItem(key, JSON.stringify(versions));
  } catch (error) {
    console.error("[useDiagramHistory] Failed to persist history:", error);
  }
}

export function useDiagramHistory() {
  const { storage } = useSessionScope();
  const key = HISTORY_KEY;
  const [versions, setVersions] = useState<DiagramVersion[]>([]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setVersions(readHistory(storage, key));
    });
    return () => {
      cancelled = true;
    };
  }, [key, storage]);

  const addVersion = useCallback((code: string, format: string, label?: string) => {
    const entry: DiagramVersion = {
      code,
      format,
      savedAt: new Date().toISOString(),
      label: label?.slice(0, 80),
    };
    setVersions((prev) => {
      if (prev.at(-1)?.code === code) return prev;
      const next = [...prev, entry].slice(-MAX_VERSIONS);
      writeHistory(storage, key, next);
      return next;
    });
  }, [key, storage]);

  return { versions, addVersion };
}
