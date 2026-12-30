// src/features/utilities/charts/lib/history.ts
/**
 * Version history for the Chart.js Generator.
 * Every generated chart is pushed to a localStorage list (capped), so users
 * can revisit and restore earlier versions into the "Previous Code" field.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import type { KeyValueStorage } from "@/features/sessions/lib/session-storage";
import { useSessionScope } from "@/features/sessions/components/tool-sessions";

export interface ChartVersion {
  code: string;
  savedAt: string;
  /** The instruction that made it. Missing on versions saved before it was added. */
  label?: string;
}

const HISTORY_KEY = "tools.charts.history.v1";
const MAX_VERSIONS = 20;

function readHistory(storage: KeyValueStorage, key: string): ChartVersion[] {
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is ChartVersion =>
          !!entry &&
          typeof entry === "object" &&
          typeof (entry as ChartVersion).code === "string" &&
          typeof (entry as ChartVersion).savedAt === "string"
      )
      .slice(-MAX_VERSIONS);
  } catch (error) {
    console.error("[useChartHistory] Failed to read history:", error);
    return [];
  }
}

function writeHistory(storage: KeyValueStorage, key: string, versions: ChartVersion[]) {
  try {
    storage.setItem(key, JSON.stringify(versions));
  } catch (error) {
    console.error("[useChartHistory] Failed to persist history:", error);
  }
}

export function useChartHistory() {
  const { storage } = useSessionScope();
  const key = HISTORY_KEY;
  const [versions, setVersions] = useState<ChartVersion[]>([]);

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

  /**
   * Reads the stored list, adds the version and writes it back. This runs in the event handler,
   * not inside a state updater: React can run an updater during render, and the storage write
   * would then update another component mid-render.
   */
  const addVersion = useCallback((code: string, label?: string) => {
    const current = readHistory(storage, key);
    if (current.at(-1)?.code === code) {
      setVersions(current);
      return;
    }
    const entry: ChartVersion = {
      code,
      savedAt: new Date().toISOString(),
      label: label?.slice(0, 80),
    };
    const next = [...current, entry].slice(-MAX_VERSIONS);
    writeHistory(storage, key, next);
    setVersions(next);
  }, [key, storage]);

  return { versions, addVersion };
}
